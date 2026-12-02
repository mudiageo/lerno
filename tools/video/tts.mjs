#!/usr/bin/env node
/**
 * Generates the narration with ElevenLabs, one file per block, then measures
 * each file so the renderer can size every shot to its spoken length.
 *
 *   ELEVENLABS_API_KEY=... node tools/video/tts.mjs --voice <voice_id>
 *
 * Flags:
 *   --voice <id>     ElevenLabs voice id (default: Alice, a premade voice)
 *   --model <id>     ElevenLabs model (default: eleven_multilingual_v2)
 *   --on-device      use the on-device narration variants where provided
 *   --dry-run        no API calls; every block is a flat 8s placeholder
 *   --estimate       no API calls; estimate speech from word count (~150 wpm)
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'out');
const AUDIO = join(OUT, 'audio');

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const has = (name) => args.includes(`--${name}`);

const voiceId = flag('voice', 'Xb7hH8MSUJpSbSDYk0k2');
const modelId = flag('model', 'eleven_multilingual_v2');

// A free ElevenLabs plan can only render premade voices. Rachel and most of the
// shared library 402 with paid_plan_required, so keep a short premade chain and
// lock onto the first one that the account can actually use.
const PREMADE_VOICES = [
  'Xb7hH8MSUJpSbSDYk0k2', // Alice — clear, engaging educator
  'EXAVITQu4vr4xnSDxMaL', // Sarah — mature, reassuring, confident
  'cjVigY5qzO86Huf0OWal', // Eric — smooth, trustworthy
  'SAz9YHcvj6GT2YYXdXww' // River — relaxed, neutral, informative
];
let activeVoiceId = null;
const onDevice = has('on-device');
const dryRun = has('dry-run');
const estimate = has('estimate');

const script = JSON.parse(await readFile(join(here, 'script.json'), 'utf8'));

function probeDuration(file) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
    { encoding: 'utf8' }
  );
  const value = Number.parseFloat(out.trim());
  if (!Number.isFinite(value)) throw new Error(`Could not read duration of ${file}`);
  return value;
}

async function requestSpeech(voice, text, file) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error('ELEVENLABS_API_KEY is not set');

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
    voice
  )}?output_format=mp3_44100_128`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg'
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      voice_settings: script.voiceSettings
    })
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    const error = new Error(`ElevenLabs ${res.status}: ${detail.slice(0, 400)}`);
    error.libraryVoice = res.status === 402 && /paid_plan_required/i.test(detail);
    throw error;
  }

  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

async function synthesise(text, file) {
  const candidates = activeVoiceId
    ? [activeVoiceId]
    : [...new Set([voiceId, ...PREMADE_VOICES])];
  let lastError;

  for (const candidate of candidates) {
    try {
      await requestSpeech(candidate, text, file);
      if (!activeVoiceId) {
        activeVoiceId = candidate;
        if (candidate !== voiceId) {
          console.log(`  voice: ${candidate} (premade fallback for ${voiceId})`);
        }
      }
      return;
    } catch (error) {
      lastError = error;
      if (!error.libraryVoice || activeVoiceId) throw error;
      console.warn(`  voice ${candidate} needs a paid plan; trying a premade voice`);
    }
  }

  throw lastError;
}

await mkdir(AUDIO, { recursive: true });

if (!dryRun && !estimate && !process.env.ELEVENLABS_API_KEY) {
  console.error(
    'ELEVENLABS_API_KEY is missing.\n' +
      'Locally: export it in your shell.\n' +
      'In CI: add it as a repository secret named ELEVENLABS_API_KEY.'
  );
  process.exit(1);
}

const timings = [];
let cursor = 0;
const LEAD_IN = 0.35;
const TAIL = 0.45;

for (const block of script.blocks) {
  const text = onDevice && block.textOnDevice ? block.textOnDevice : block.text;
  const file = join(AUDIO, `${block.id}.mp3`);

  let duration;
  if (dryRun) {
    duration = 8;
  } else if (estimate) {
    // A raw preview without spending ElevenLabs credits. 150 wpm is the pace
    // the script was written for; the real MP3s replace this in the final run.
    const words = text.split(/\s+/).filter(Boolean).length;
    duration = (words / 150) * 60;
  } else {
    console.log(`• ${block.id}`);
    await synthesise(text, file);
    duration = probeDuration(file);
  }

  const shot = Number((LEAD_IN + duration + TAIL).toFixed(3));
  timings.push({
    id: block.id,
    text,
    audio: dryRun || estimate ? null : resolve(file).replaceAll('\\', '/'),
    audioDuration: Number(duration.toFixed(3)),
    start: Number(cursor.toFixed(3)),
    shotDuration: shot,
    end: Number((cursor + shot).toFixed(3))
  });
  cursor += shot;
}

const total = Number(cursor.toFixed(3));
await writeFile(
  join(OUT, 'timings.json'),
  JSON.stringify({ voiceId: activeVoiceId ?? voiceId, modelId, onDevice, total, blocks: timings }, null, 2)
);

console.log(`\n${timings.length} blocks • ${total.toFixed(1)}s of narration`);
if (dryRun) console.log('Dry run: timings written, no audio generated.');

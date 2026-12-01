#!/usr/bin/env node
/**
 * Puts the narration on the recording, at the times the recording actually
 * reached each block.
 *
 *   node tools/video/mux.mjs
 *
 * Reads   tools/video/out/marks.json    from record-demo.mjs
 *         tools/video/out/timings.json  from tts.mjs
 * Writes  tools/video/out/video/picture-lock.mp4   silent, trimmed
 *         tools/video/out/lerno-demo.mp4           narration + picture
 *         tools/video/out/captions.srt
 *
 * The audio is never stretched to fit the picture and the picture is never
 * stretched to fit the audio. Each line is dropped in where its block began.
 */

import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, 'out');
const videoDir = join(outDir, 'video');

const LEAD_IN = 0.35; // a beat of silence before each line
const W = 1920;
const H = 1080;

const ffmpeg = (args) =>
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: ['ignore', 'inherit', 'inherit']
  });

const probe = (args) =>
  execFileSync('ffprobe', ['-v', 'error', ...args], { encoding: 'utf8' }).trim();

const marks = JSON.parse(await readFile(join(outDir, 'marks.json'), 'utf8'));
const timings = JSON.parse(await readFile(join(outDir, 'timings.json'), 'utf8'));
const byId = new Map(timings.blocks.map((block) => [block.id, block]));

await mkdir(videoDir, { recursive: true });

const source = marks.video;
const leading = marks.leading;

console.log(`Trimming ${leading.toFixed(2)}s of setup from the recording…`);

const pictureLock = join(videoDir, 'picture-lock.mp4');
ffmpeg([
  '-ss',
  leading.toFixed(3),
  '-i',
  source,
  '-vf',
  `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=black,fps=30,format=yuv420p`,
  '-an',
  '-c:v',
  'libx264',
  '-preset',
  'medium',
  '-crf',
  '20',
  '-movflags',
  '+faststart',
  pictureLock
]);

const pictureDuration = Number.parseFloat(
  probe(['-show_entries', 'format=duration', '-of', 'csv=p=0', pictureLock])
);

/** Narration cue placement, relative to the trimmed picture. */
const cues = [];
for (const mark of marks.marks) {
  const timing = byId.get(mark.id);
  if (!timing?.audio) continue;
  const start = Math.max(0, mark.start - leading + LEAD_IN);
  if (start >= pictureDuration) {
    console.warn(`  ! ${mark.id} starts after the picture ends — dropped`);
    continue;
  }
  cues.push({ id: mark.id, start, audio: timing.audio, text: timing.text, duration: timing.audioDuration });
}

if (cues.length === 0) throw new Error('No narrated blocks to place. Did tts.mjs run?');

const inputs = [];
for (const cue of cues) inputs.push('-i', cue.audio);

const chains = cues.map((cue, index) => {
  const delayMs = Math.round(cue.start * 1000);
  return `[${index + 1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[a${index}]`;
});

const mixed =
  cues.map((_, index) => `[a${index}]`).join('') +
  `amix=inputs=${cues.length}:normalize=0:dropout_transition=0[voice]`;

const filter = `${chains.join(';')};${mixed};[voice]apad,atrim=0:${pictureDuration.toFixed(
  3
)},asetpts=N/SR/TB[aout]`;

const combined = join(outDir, 'lerno-demo.mp4');
ffmpeg([
  '-i',
  pictureLock,
  ...inputs,
  '-filter_complex',
  filter,
  '-map',
  '0:v',
  '-map',
  '[aout]',
  '-c:v',
  'copy',
  '-c:a',
  'aac',
  '-b:a',
  '192k',
  '-ar',
  '48000',
  '-shortest',
  '-movflags',
  '+faststart',
  combined
]);

// Two-line captions, one cue per block, timed to the narration itself.
const wrap = (text, width = 58) => {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (`${line} ${word}`.trim().length > width && line) {
      lines.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`.trim();
    }
  }
  if (line) lines.push(line.trim());
  return lines.join('\n');
};

const stamp = (seconds) => {
  const ms = Math.round(seconds * 1000);
  const h = String(Math.floor(ms / 3_600_000)).padStart(2, '0');
  const m = String(Math.floor((ms % 3_600_000) / 60_000)).padStart(2, '0');
  const s = String(Math.floor((ms % 60_000) / 1000)).padStart(2, '0');
  return `${h}:${m}:${s},${String(ms % 1000).padStart(3, '0')}`;
};

const srt = [];
cues.forEach((cue, index) => {
  srt.push(
    String(index + 1),
    `${stamp(cue.start)} --> ${stamp(Math.min(pictureDuration, cue.start + cue.duration))}`,
    wrap(cue.text),
    ''
  );
});
await writeFile(join(outDir, 'captions.srt'), srt.join('\n'));

console.log(`\nPicture lock: ${pictureLock}`);
console.log(`Narration:    ${cues.length} cues`);
console.log(`Combined:     ${combined}`);
console.log(`Duration:     ${pictureDuration.toFixed(1)}s`);
if (pictureDuration > 180) {
  console.warn('\nWARNING: over 3:00 — Devpost only looks at the first 3 minutes.');
}

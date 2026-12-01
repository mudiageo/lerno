#!/usr/bin/env node
/**
 * Renders the demo video from the narration timings.
 *
 *   node tools/video/render.mjs
 *
 * Reads  tools/video/timings.json  (written by tts.mjs)
 * Writes tools/video/out/segments/*.mp4
 *        tools/video/out/video/picture-lock.mp4   (silent)
 *        tools/video/out/lerno-demo.mp4           (with narration)
 *        tools/video/out/captions.srt
 *
 * Sync is structural, not manual: every shot lasts exactly its own narration
 * plus a fixed lead-in and tail, so audio and picture cannot drift.
 */

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..');
const assets = join(repo, 'docs', 'buildhybridai2026', 'submission');
const OUT = join(here, 'out');
const SEG = join(OUT, 'segments');
const VIDEO = join(OUT, 'video');

const FPS = 30;
const W = 1920;
const H = 1080;
const TITLE_SECONDS = 3;
const END_SECONDS = 3;

const run = (args, options = {}) =>
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: ['ignore', 'inherit', 'inherit'],
    ...options
  });

const timings = JSON.parse(await readFile(join(OUT, 'timings.json'), 'utf8'));
const script = JSON.parse(await readFile(join(here, 'script.json'), 'utf8'));
const imageById = new Map(script.blocks.map((block) => [block.id, block.image]));

await rm(SEG, { recursive: true, force: true });
await mkdir(SEG, { recursive: true });
await mkdir(VIDEO, { recursive: true });

/** Blurred fill + centred screenshot + slow push-in + fades. */
function pictureFilter(duration) {
  const fadeOut = Math.max(0, duration - 0.45).toFixed(2);
  const frames = Math.max(1, Math.ceil(duration * FPS));
  return [
    `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},`,
    `gblur=sigma=36,eq=brightness=-0.18:saturation=0.85[bg]`,
    `;[0:v]scale=1680:1040:force_original_aspect_ratio=decrease[fg]`,
    `;[bg][fg]overlay=(W-w)/2:(H-h)/2[comp]`,
    `;[comp]zoompan=z='min(1+0.0004*on,1.06)'`,
    `:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`,
    `:d=${frames}:s=${W}x${H}:fps=${FPS},format=yuv420p`,
    `,fade=t=in:st=0:d=0.4,fade=t=out:st=${fadeOut}:d=0.4[v]`
  ].join('');
}

function encodeSegment({ image, audio, duration, file }) {
  const args = [
    '-loop',
    '1',
    '-framerate',
    String(FPS),
    '-t',
    duration.toFixed(3),
    '-i',
    image
  ];

  if (audio) {
    args.push('-i', audio);
  } else {
    args.push('-f', 'lavfi', '-t', duration.toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo');
  }

  const audioFilter = audio
    ? `[1:a]adelay=350|350,apad,atrim=0:${duration.toFixed(3)},asetpts=N/SR/TB[a]`
    : `[1:a]atrim=0:${duration.toFixed(3)},asetpts=N/SR/TB[a]`;

  args.push(
    '-filter_complex',
    `${pictureFilter(duration)};${audioFilter}`,
    '-map',
    '[v]',
    '-map',
    '[a]',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-r',
    String(FPS),
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    file
  );

  console.log(`• ${file.split(/[\\/]/).pop()}`);
  run(args);
}

const segments = [];

encodeSegment({
  image: join(assets, 'video-assets', 'title-card.png'),
  audio: null,
  duration: TITLE_SECONDS,
  file: join(SEG, '00-title.mp4')
});
segments.push('00-title.mp4');

for (const [index, block] of timings.blocks.entries()) {
  const image = imageById.get(block.id);
  if (!image) throw new Error(`No image mapped for block ${block.id} in script.json`);
  const name = `${String(index + 1).padStart(2, '0')}-${block.id}.mp4`;
  encodeSegment({
    image: join(assets, image),
    audio: block.audio,
    duration: block.shotDuration,
    file: join(SEG, name)
  });
  segments.push(name);
}

encodeSegment({
  image: join(assets, 'video-assets', 'end-card.png'),
  audio: null,
  duration: END_SECONDS,
  file: join(SEG, '99-end.mp4')
});
segments.push('99-end.mp4');

await writeFile(
  join(SEG, 'concat.txt'),
  segments.map((name) => `file '${name}'`).join('\n') + '\n'
);

const combined = join(OUT, 'lerno-demo.mp4');
run([
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  'concat.txt',
  '-c',
  'copy',
  '-movflags',
  '+faststart',
  combined
], { cwd: SEG });

run(['-i', combined, '-an', '-c', 'copy', join(VIDEO, 'picture-lock.mp4')]);

// One caption cue per block, wrapped to two lines.
const wrap = (text, width = 58) => {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > width && line) {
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
  const f = String(ms % 1000).padStart(3, '0');
  return `${h}:${m}:${s},${f}`;
};

let cue = 1;
const srt = [];
for (const block of timings.blocks) {
  const start = block.start + 0.35;
  const end = start + block.audioDuration;
  srt.push(
    `${cue++}`,
    `${stamp(start)} --> ${stamp(end)}`,
    wrap(block.text),
    ''
  );
}
await writeFile(join(OUT, 'captions.srt'), srt.join('\n'));

const probe = execFileSync(
  'ffprobe',
  ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', combined],
  { encoding: 'utf8' }
).trim();

console.log(`\nCombined video: ${combined}`);
console.log(`Duration: ${Number.parseFloat(probe).toFixed(1)}s`);
if (Number.parseFloat(probe) > 180) {
  console.warn('WARNING: over 3:00 — trim narration or drop a block.');
}

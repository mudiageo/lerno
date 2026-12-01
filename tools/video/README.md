# Demo video pipeline

Builds the narrated demo video from **screenshots + ElevenLabs narration + ffmpeg**.
Every step runs in CI, so the output is reproducible and nobody has to hand-edit a timeline.

```
script.json ──► tts.mjs ──► out/audio/*.mp3 + out/timings.json
                                   │
                                   ▼
                            render.mjs ──► out/segments/*.mp4
                                   ├──────► out/video/picture-lock.mp4   (silent)
                                   ├──────► out/lerno-demo.mp4           (with narration)
                                   └──────► out/captions.srt
```

## Why it stays in sync

There is no manual alignment. Each block's shot duration is **derived** from its own
audio file:

```
shot = 0.35s lead-in + audio duration + 0.45s tail
```

The renderer reads `out/timings.json`, sizes the shot from that number, and concats.
Change a line of narration and the picture re-times itself. Drift is impossible.

## Running it

1. Add the secret **`ELEVENLABS_API_KEY`** in GitHub → Settings → Secrets and variables → Actions.
   Never put the key in the repo.
2. Actions → **Demo video** → Run workflow.
3. Set `voice_id` if you want a specific voice (default is Rachel).
4. Download the artifacts:
   - `narration-audio` — the nine MP3 files
   - `picture-lock` — silent 1080p video
   - `lerno-demo` — combined video, captions, timings

Locally, with `ffmpeg` on PATH:

```bash
export ELEVENLABS_API_KEY=...
node tools/video/tts.mjs --voice <voice_id>
node tools/video/render.mjs
```

Without a key you can still check the timing model:

```bash
node tools/video/tts.mjs --dry-run   # fixed 8s shots, no audio, no API calls
```

## Shots

Each block in `script.json` is one shot: one screenshot, held for its narration length,
with a slow push-in, a blurred fill behind it, and fades. Order is array order.

```
screenshots/01-landing.jpg        → 01-intro
screenshots/02-hybrid-public.jpg  → 02-lab
screenshots/03-revision-pack.jpg  → 03-revision
screenshots/04-private-pass.jpg   → 04-private
screenshots/05-instant-enhanced.jpg → 05-tutor
screenshots/07-curriculum.jpg     → 06-curriculum
screenshots/06-snap-and-mark.jpg  → 07-snap
screenshots/10-ai-history.jpg     → 08-history
screenshots/09-ai-tools.jpg       → 09-close
```

To change a shot, edit `image` in `script.json`. To add one, add a block and a screenshot.
Title and end cards come from `video-assets/` and are always 3 seconds.

## The on-device rule

Two blocks (`02-lab`, `03-revision`) have a `textOnDevice` variant. It is only used when the
workflow is run with `on_device: true`, and it should only be used if the recording machine
genuinely shows the on-device model as ready.

It is **not** available in GitHub Actions: the runner is headless Linux Chrome, which cannot
run Gemini Nano. A CI build therefore always produces the truthful `IN_CLOUD` narration, and
the screenshots must show `IN_CLOUD`. Do not flip the flag to make the claim sound better —
that would be a false statement about how the product works.

## What this is not

This is a narrated walkthrough of real product screenshots, not a live screen recording.
It is honest, repeatable, and easy to edit, but it cannot show a click happening. If a
judge expects to see the interface being used, a captured screen recording is still better.

## Requirements

- Node 22+
- ffmpeg + ffprobe (preinstalled on `ubuntu-latest`)
- ElevenLabs key for narration

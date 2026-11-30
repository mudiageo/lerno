# Video editing guide — Shotcut (beginner-friendly)

## Which editor?

Use **Shotcut**. It is free, open-source, and more predictable than OpenShot for trimming, text and H.264 export on Windows. OpenShot is fine if you already prefer its drag-and-drop layout, but Shotcut is the safer choice for a timed 2:45 submission.

A storyboard is **not** required by Devpost. The generated shotboard is only an OBS aid; see [`SHOTBOARD.md`](./SHOTBOARD.md).

## Assets already generated

| File                                                                         | Use                                                                     |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [`video-assets/title-card.png`](./video-assets/title-card.png)               | Put at the start for 2 seconds. 1920×1080.                              |
| [`video-assets/end-card.png`](./video-assets/end-card.png)                   | Put at the end for 3 seconds. 1920×1080.                                |
| [`video-assets/captions-primary.srt`](./video-assets/captions-primary.srt)   | Starter captions if the on-device badge is available.                   |
| [`video-assets/captions-fallback.srt`](./video-assets/captions-fallback.srt) | Starter captions if the badge reads `unavailable`.                      |
| [`video-assets/generate-assets.py`](./video-assets/generate-assets.py)       | Regenerates cards, thumbnail and contact sheet with the canonical logo. |
| [`video-storyboard.jpg`](./video-storyboard.jpg)                             | One-page visual shot list.                                              |
| [`screenshots/`](./screenshots/)                                             | Devpost gallery images, 1200×800 (3:2).                                 |

The SRT files are a **starting point**: adjust wording or timing so captions match what you actually say. Use the fallback file if you skip the offline shot.

## Step-by-step in Shotcut

1. **Create the project**
   - Open Shotcut → `New Project`.
   - Set Video Mode to `HD 1080p 30 fps` if prompted.

2. **Import everything**
   - `Open File` → select the OBS recording, `title-card.png`, `end-card.png`, and your music file.
   - Drag the **title card** to the timeline first. Select it → `Properties` → set duration to about **2 seconds**.
   - Drag the **recording** after it.
   - Drag the **end card** last. Set duration to about **3 seconds**.

3. **Cut out waiting**
   - Move the playhead to a pause or loading section.
   - Press **S** to split.
   - Select the unwanted clip and press **Delete**, or right-click → `Ripple Delete` so the timeline closes the gap.
   - Repeat until the whole video is near **2:45**. Do not spend 10 seconds on model loading.

4. **Add music**
   - Drag the audio file to the `A1` track.
   - Select the music clip → `Properties` or `Filters → Gain / Volume`.
   - Set music around **-20 to -25 dB**. If narration is too quiet, raise the **voice** track by 3–6 dB instead of lowering narration.
   - Use instrumental music only. No lyrics, no copyrighted track you cannot verify.

5. **Add captions**
   - If your Shotcut version has `Subtitles → Import SRT`, import the correct SRT file.
   - Otherwise add `Filters → Text: Simple` at each cue and type the short caption. Keep each caption to one line where possible.
   - Put captions low enough that they do not cover the capability badge or source labels.

6. **Check the honest-fallback rule**
   - If the capability badge reads `unavailable`, use `captions-fallback.srt` and do **not** show or say an offline/on-device claim.
   - If the badge reads ready/downloadable and you genuinely demonstrate offline behaviour, use `captions-primary.srt`.

7. **Export**
   - `Export` → preset `H.264 High Profile` or `Default`.
   - Resolution `1920×1080`, frame rate `30 fps`.
   - Format `MP4`, video codec `H.264`, audio codec `AAC 160 kbps / 48 kHz`.
   - Video bitrate around `6000 kbps` is enough for screen recording.
   - Export to `lerno-demo.mp4`.

8. **Watch the exported file**
   - Watch the **first 3 minutes** exactly as YouTube will show it.
   - Confirm audio is audible, captions are readable, and the end card appears.

## If you choose OpenShot instead

- Drag the recording and both PNG cards onto the timeline.
- Use the **Razor** tool (or `S`) to split, then right-click → `Remove` unwanted clips.
- Drag audio to an Audio track and lower its volume in clip properties.
- Export with `H.264 MP4`, `1920×1080`, `30 fps`.
- OpenShot is simpler to look at, but Shotcut tends to be steadier for precise cuts and export.

## Final video checklist

- [ ] Total length **≤ 3:00**, ideally about **2:45**.
- [ ] First 2 seconds: title card, then the app.
- [ ] Capability badge visible early.
- [ ] Source labels (`ON_DEVICE` / `IN_CLOUD`) visible during generation.
- [ ] No `ON_DEVICE` claim when the badge says `unavailable`.
- [ ] Captions match speech and do not cover important UI.
- [ ] Music is quiet, instrumental and licence-safe.
- [ ] No secrets, `.env`, tokens, debug tokens, private data or unrelated tabs.
- [ ] End card shows `lerno.mudiageo.tech` and the repo.
- [ ] Exported as 1080p MP4/H.264 with AAC audio.
- [ ] Uploaded to YouTube as **public or unlisted, no password**.
- [ ] URL pasted into Devpost before the freeze at **30 Nov 2026, 22:00 UTC**.

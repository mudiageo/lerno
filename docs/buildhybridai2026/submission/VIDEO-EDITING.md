# Video editing guide — Shotcut (beginner-friendly)

## Which editor?

Use **Shotcut** or **OpenShot** — both are free and open-source. Shotcut is a little more predictable for precise cuts; OpenShot is simpler if you already prefer its drag-and-drop layout. Both workflows are below, so use the one you already have open.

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

## Step-by-step in OpenShot

1. **Create the project**
   - `File → New Project`.
   - `File → Choose Profile` → **HD 1080p 30 fps**.

2. **Import everything**
   - `File → Import Files` (or drag into **Project Files**): the OBS recording, `title-card.png`, `end-card.png`, and your music file.
   - Drag **title-card.png** to the first video track. Select it → `Properties` → set duration to **2 seconds**.
   - Drag the **recording** after it.
   - Drag **end-card.png** last. Set its duration to **3 seconds**.
   - If a PNG does not fill the frame, use `Properties → Scale` / **Keep aspect ratio** to fit it.

3. **Cut out waiting**
   - Click the timeline and press `Shift+3` to give it keyboard focus.
   - Move the playhead to a pause or loading section. Press `Ctrl+K` to split.
   - Select the unwanted clip and press `Delete`, or right-click → **Remove** so the timeline closes the gap.
   - Use `←` / `→` for frame steps and `,` / `.` to nudge. Aim for **≤ 2:45**; do not leave 10 seconds of model loading.

4. **Add music**
   - Drag the audio file to an **A1** track.
   - Select the music clip → `Properties → Volume`; keep it around **0.08–0.12** so narration stays clear. An audio **Compressor** effect also helps.
   - Use instrumental, licence-safe music only.

5. **Add captions**
   - Show the captions panel with `View → Docks → Captions`.
   - Import `video-assets/captions-fallback.srt` if the capability badge reads `unavailable`; use `captions-primary.srt` only if you genuinely demonstrate on-device behaviour.
   - If your OpenShot version does not expose an import button, drag the **Caption** effect onto the recording clip and paste the SRT text into its `caption_text` property.
   - In the Caption properties, use roughly **font size 36–42**, **bottom margin 0.08**, **background alpha 0.35**, and **fade in/out 0.1**. Drag the white caption rectangle in the preview so it does not cover the capability badge or `ON_DEVICE` / `IN_CLOUD` labels.

6. **Export**
   - `File → Export Video`.
   - Simple mode: format **MP4**, profile **HD 1080p 30 fps**, quality **High** (≈6000 kbps).
   - Advanced mode: video codec **libx264 / H.264**, audio codec **AAC 160 kbps / 48 kHz**.
   - Export to `lerno-demo.mp4`.

7. **Check the export**
   - Watch the first **3 minutes** exactly as YouTube will show it.
   - Confirm audio is audible, captions are readable, and the end card appears.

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

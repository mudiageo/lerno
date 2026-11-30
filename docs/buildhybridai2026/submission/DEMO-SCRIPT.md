# Demo video — record now (≤3:00, YouTube)

Only the **first 3 minutes** are reviewed. Target **2:45**. Upload immediately after recording: YouTube processing can take hours, and the submission freezes at **30 Nov, 22:00 UTC**.

For a visual cue sheet with screenshots and a one-page contact sheet, open [`SHOTBOARD.md`](./SHOTBOARD.md) and [`video-storyboard.jpg`](./video-storyboard.jpg). For beginner editing in Shotcut or OpenShot, plus generated title/end cards and starter captions, see [`VIDEO-EDITING.md`](./VIDEO-EDITING.md). A storyboard is not required by Devpost; it just makes the OBS run easier.

## Pre-flight (before pressing record)

1. **Free memory.** Close spare Chrome tabs. This machine has ~8 GB total and very little free; the on-device model download needs room.
2. **Browser:** current Chrome Desktop (158 here). **No browser flag is required.** Open `https://lerno.mudiageo.tech/hybrid` in your normal profile.
3. **Prepare the model:** click **Prepare model** once and wait until the capability badge reads **On-device model ready**. Keep that tab open. On this recording machine Chrome reports `unavailable` even after 8+ minutes, so plan on the fallback below unless your own Chrome reports `downloadable`/`ready`. Never claim `ON_DEVICE` when the badge says otherwise.
4. **Signed-in check:** in another tab, sign in with `judge@lerno.app` / `HybridJudge2026!`, click **AI Tools** in the left sidebar, open **History**, and confirm the seeded courses and results appear. To switch accounts later, click your avatar/username at the bottom of the sidebar → **Sign out**. Close that tab; you will sign in on camera at shot 7.
5. **Recorder:** OBS Studio (setup below), notifications muted, no password-manager popups.
6. **Never show** `.env`, console secrets, App Check debug tokens, real student data or private emails. The demo account password is public by design; that is fine.

## OBS setup (once, then a 10-second test)

- **Settings → Video:** Base (Canvas) `1920x1080`, Output `1920x1080`, FPS `30`.
- **Settings → Output:** Output Mode `Advanced`, Recording Format `mp4` (or `mkv` then remux), Encoder `NVENC H.264` if available otherwise `x264` on `veryfast`, Rate Control `CBR`, Bitrate `6000 kbps`, Audio `AAC` `160 kbps` `48 kHz`.
- **Sources:** `Window Capture` → the **Chrome window** (not Display Capture, so nothing else leaks on camera). For the offline shot, dock DevTools → Network inside that same Chrome window so it stays in frame; use Display Capture only if you want to show the Wi‑Fi toggle.
- **Audio:** add `Mic/Aux` only if you narrate, with noise suppression on. Otherwise remove the source.
- **Hotkeys:** set Start/Stop Recording to keys you can press without leaving Chrome (for example `Ctrl+Alt+R` / `Ctrl+Alt+S`).
- **Test:** record 10 seconds, stop, play it back — confirm Chrome is sharp, audio is audible, and no OBS controls are in frame.
- **Disk:** confirm the recording directory has at least 2 GB free.

## Shot list

| Time      | Action                    | Say / show                                                                                                                                                                                                                                         |
| --------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:15 | Face camera, then the app | "Lerno already helped students with notes, quizzes and past questions. This submission is its new Firebase AI Logic hybrid layer: useful work on-device when the network is gone, deeper cloud answers when needed, and always labelled."          |
| 0:15–0:30 | `/hybrid`, logged out     | Show the capability badge, **WEB CONFIG LOADED**, and the four tool tabs. "No account needed to try this."                                                                                                                                         |
| 0:30–0:55 | Revision Pack             | Paste: `Binary search works on a sorted array by comparing the middle element and halving the range. O(log n) time, O(1) space iterative.` Pick a course/topic, click **Generate pack**, point at the `ON_DEVICE` badge.                           |
| 0:55–1:15 | Offline proof             | With the page still loaded, switch DevTools → Network → **Offline** (or turn off Wi‑Fi). Generate a second pack, show the queued/offline state, reconnect and show the sync.                                                                       |
| 1:15–1:30 | Private Pass              | Paste: `Student: Ada Example, matric DEMO/000/000 needs a study plan.` Show masked output and the **kept on device** counter. Explain that redaction runs locally before any cloud call.                                                           |
| 1:30–1:50 | Instant + Enhanced        | Show the fast `ON_DEVICE` answer, then the deeper `IN_CLOUD` answer. "Private Pass ran first; the cloud call only happens when depth is needed."                                                                                                   |
| 1:50–2:05 | Curriculum Bootstrap      | Paste a short prospectus or upload a small PDF, click **Read curriculum**, show structured courses and the editable preview, then confirm.                                                                                                         |
| 2:05–2:15 | Snap-and-Mark             | Show a past-question photo being marked, including any `IN_CLOUD` escalation badge.                                                                                                                                                                |
| 2:15–2:35 | Sign in on camera         | Log in with the judge account, click **AI Tools** in the left sidebar, then click **History** to show the seeded examples and kind/course/source filters. "Nothing reaches the account until a user reviews and saves it; private is the default." |
| 2:35–2:45 | Close                     | Show the **data saved** counter, then `github.com/mudiageo/lerno` (Apache-2.0) and `lerno.mudiageo.tech`. "Every judged inference call goes through Firebase AI Logic. Thanks."                                                                    |

**Fallback if the badge says unavailable:** at shot 2 say, "This browser has no on-device model, so the app truthfully falls back to Firebase AI Logic cloud and labels it `IN_CLOUD` — that is the hybrid safety behaviour." Skip the airplane-mode shot and spend that time on Private Pass and the signed-in history.

## After recording

- Trim to **under 3:00**; export MP4 1080p.
- Upload to YouTube as **public or unlisted, no password**, paste the URL into Devpost, then submit before **22:00 UTC**.
- Keep `https://lerno.mudiageo.tech` public and free through 16 Dec.

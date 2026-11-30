# Recording runbook — click-by-click

Follow this top to bottom. It assumes you record **silent video first**, cut it, then record the voiceover from `VO-SCRIPT.md`. Do not skip ahead.

Total: about 90 minutes if nothing fights you. Recording alone is ~25 minutes.

---

## Part 0 — Setup (15 min, do once)

### 0.1 Phone

1. Open this page on the phone and add it to your home screen.
2. Open the voice recorder app. Set quality to the highest available / WAV if offered.
3. Turn on **Do Not Disturb**. Mute notifications.
4. Test: record 8 seconds of speech, stop, play it back on the laptop speakers. It must be clear, no hiss, no fan.

You are not recording voice yet. This is just the test.

### 0.2 PC — browser

1. Close every Chrome window except one.
2. In that window press `Ctrl+Shift+B` to hide the bookmarks bar.
3. Check zoom is **100%** (`Ctrl+0`).
4. Open a second tab with the paste bank at the bottom of this file. You will copy from it.
5. Maximise the window.

### 0.3 PC — app state

1. Go to `https://lerno.mudiageo.tech/hybrid`.
2. Look at the capability badge near the top of the lab card.
3. **It must say `On-device model unavailable`.** That is what this machine does, and the whole script is written for it.
4. If it says ready or downloadable instead, **stop and tell me** — the narration would be wrong.
5. Do **not** click `Prepare model`. It is cut from the video.

### 0.4 PC — assets on the desktop

Have these four paste blocks and one photo ready:

- `PASTE 1` — revision notes
- `PASTE 2` — the private-pass line with the fake student
- `PASTE 3` — the tutor question
- `PASTE 4` — the short prospectus

All four are in the **paste bank** at the bottom of this file. Open that section on the PC in a second window so you can copy from it.

Plus one **photo of a question and a handwritten answer**, as JPEG or PNG. If you do not have one, write one line of maths on paper, shoot it with your phone, and move the file to the desktop.

### 0.5 OBS

1. `Settings → Video`: Base `1920x1080`, Output `1920x1080`, FPS `30`.
2. `Settings → Output`: Advanced, format `mp4`, encoder `x264` on `veryfast` if NVENC is not listed, CBR `6000 kbps`, audio AAC `160 kbps`.
3. Sources: remove any Mic source. Add only `Window Capture` → **the Chrome window**. Not display capture.
4. `Settings → Hotkeys`: set Start Recording to `Ctrl+Alt+R` and Stop Recording to `Ctrl+Alt+S`.
5. Check 2 GB+ free on the recording drive.
6. Test: record 5 seconds, stop, play. Chrome must be sharp and the mouse cursor must be visible. If the cursor is missing, switch that source to `Display Capture` and make sure nothing private is on screen.

---

## Part 1 — Record the video (25 min)

Seven separate clips. Start and stop OBS for each one. Each clip is already isolated, so you never have to hunt for a cut point inside a long take.

Rules for every clip:

- Move the mouse **slowly**. Hover, then click.
- After any click that loads something, **hold still and count 2 seconds**.
- When you land on a screen you want the viewer to read, **count 3 seconds** before moving.
- If you mess up: stop, delete that file, do the clip again. Never try to salvage it.
- Do not talk. The mic is off.

### Shot 1 — Hybrid Lab, signed out (target 16 s)

1. Confirm you are **not** signed in. If your avatar shows in a corner, sign out first.
2. Scroll to the very top of `/hybrid`.
3. Press `Ctrl+Alt+R`.
4. Hold still on the header and the lab card. Count **3 seconds**.
5. Move the mouse slowly to the capability badge. Hover it. Count **3 seconds**.
6. Move slowly along the four tabs: `Revision Pack`, `Private Pass`, `Instant + Enhanced`, `Snap-and-Mark`. Pause about 1 second on each.
7. Count 2 seconds. Press `Ctrl+Alt+S`.

### Shot 2 — Revision Pack (target 28 s)

1. Click the `Revision Pack` tab.
2. Press `Ctrl+Alt+R`.
3. Click the **Course code** field. The course list opens. Click the first course in the list. If the list is empty, type `CS101` and press `Escape`.
4. Click **Topic**. Type `Binary search`.
5. Click **Lecture notes**. Paste `PASTE 1`.
6. Count 1 second, then click **Generate pack**.
7. **Wait** until the cards appear. Do not move the mouse. This can take 5–20 seconds. Keep recording.
8. When the cards appear, move slowly and count 3 seconds on the `IN_CLOUD` badge next to the pack title.
9. Scroll down exactly one screen so two or three cards are readable. Count 3 seconds.
10. Press `Ctrl+Alt+S`.

If a `Review before saving` box appears, that is good — leave it in frame for 2 seconds. Do not click Save.

### Shot 3 — Private Pass (target 22 s)

1. Click the `Private Pass` tab.
2. Press `Ctrl+Alt+R`.
3. Click **Text to redact**. Paste `PASTE 2`.
4. Count 1 second. Click **Run Private Pass**.
5. **Wait** for the result. Keep still.
6. Move slowly to the `Redacted copy` panel. Count 3 seconds.
7. Move to the line that starts with `kept local` and the `regex` counts. Hover it. Count 3 seconds.
8. Press `Ctrl+Alt+S`.

### Shot 4 — Instant + Enhanced (target 24 s)

1. Click the `Instant + Enhanced` tab.
2. Press `Ctrl+Alt+R`.
3. Click **Question**. Paste `PASTE 3`.
4. Click **Course code**, pick the same course as shot 2.
5. Click **Topic**. Type `Binary search`.
6. Count 1 second. Click **Answer both ways**.
7. **Wait**. Keep still.
8. When both panels appear, count 3 seconds on the left `Instant` panel, then 3 seconds on the right `Enhanced` panel.
9. Move slowly to the `IN_CLOUD` badge on each panel.
10. Press `Ctrl+Alt+S`.

### Shot 5 — Curriculum Bootstrap (target 20 s)

1. Scroll down to the **Curriculum Bootstrap** section at the bottom of `/hybrid`.
2. Press `Ctrl+Alt+R`.
3. Click **Paste text** (it is the third button in the row of three).
4. Click the **Paste curriculum text** box. Paste `PASTE 4`.
5. Count 1 second. Click **Read curriculum**.
6. **Wait** for the `Extraction summary` and `Review courses` to appear.
7. Count 3 seconds on the summary, including the `IN_CLOUD` badge and the line `Nothing is saved until you confirm.`
8. Scroll slowly through two or three course rows. Count 3 seconds.
9. Press `Ctrl+Alt+S`. Do **not** click confirm.

### Shot 6 — Snap-and-Mark (target 15 s)

1. Scroll back up. Click the `Snap-and-Mark` tab.
2. Press `Ctrl+Alt+R`.
3. Click **Course code**, pick the same course.
4. Click **Answer key** and type `B`.
5. Click **Question photo (JPEG or PNG)** and choose your prepared image.
6. Count 1 second. Click **Mark answer**.
7. **Wait**. Keep still.
8. When `Marking result` appears, count 3 seconds on the verdict and the badges (`Score`, and `Escalated to cloud for review` if shown).
9. Press `Ctrl+Alt+S`.

### Shot 7 — Signed in, AI Tools, History (target 22 s, two clips)

Record this as **7a** and **7b**.

**7a — sign in**

1. Click **Sign in** in the top-right of the page.
2. Press `Ctrl+Alt+R`.
3. Fill email `judge@lerno.app` and password `HybridJudge2026!`.
4. Click the submit button.
5. Wait for the landing page. Press `Ctrl+Alt+S` as soon as you are in.

You will cut almost all of 7a — only the click and the transition survive.

**7b — History**

1. You are now signed in. Press `Ctrl+Alt+R`.
2. Click **AI Tools** in the left sidebar.
3. Count 2 seconds on the page.
4. Click **History** at the top right.
5. Count 3 seconds on the list.
6. Click the **Kind** filter → `Tutoring`. Let the list change. Count 2 seconds.
7. Click **Course** → pick a course. Count 2 seconds.
8. Click **Source** → `In cloud`. Count 2 seconds.
9. Press `Ctrl+Alt+S`.

If History is empty, stop and tell me — the seeded rows are missing and the shot will not work.

### Shot 8 — Data saved panel (target 6 s)

1. Go back to `/hybrid`. Press `Ctrl+Alt+R`.
2. Scroll to the **Data saved locally** panel. It reads something like `0 on-device · N cloud · X avoided`.
3. Count 3 seconds.
4. Press `Ctrl+Alt+S`.

---

## Part 2 — Cut the picture lock (25 min)

1. Open OpenShot.
2. `File → Choose Profile → HD 1080p 30 fps`. **Do this before importing.**
3. `File → Import Files`: the 8 clips, `title-card.png`, `end-card.png`.
4. Drag `title-card.png` to track 1. Select it, `Properties → Duration` = **2 seconds**.
5. Drag shot 1 after it. Trim its start and end so it is about **16 s**.
6. Drag shots 2, 3, 4, 5, 6, 7a, 7b, 8 in order.
7. Trim each one:
   - Click the clip, move the playhead to just before the first useful frame, `Ctrl+K`, delete the left part, `Delete`.
   - Same at the end.
   - Inside shot 7a, keep only the last 2 seconds before the app loads.
8. Delete every waiting segment: spinners, generation pauses, page loads. If you can read it, it is too long.
9. Drag `end-card.png` last. Set duration **3 seconds**.
10. Check total duration in the timeline. Target **2:57**, hard limit **3:00**.
11. `File → Export Video` → MP4, HD 1080p 30 fps, High. Save as `picture-lock.mp4`.
12. Watch `picture-lock.mp4` once, start to finish. If a shot is wrong, fix it now. After this you do not touch the picture again.

---

## Part 3 — Record the voiceover (25 min)

Open `VO-SCRIPT.md` on the phone. Play `picture-lock.mp4` on the PC **muted**.

For each of the 9 blocks:

1. Note the block's place time from the table in `VO-SCRIPT.md`.
2. Start the phone recorder. Wait 1 second in silence.
3. Read the block once, at a normal talking pace.
4. Stop. Scroll to the next block.
5. Name the file `01-framing`, `02-lab`, `03-revision`, `04-private`, `05-instant`, `06-curriculum`, `07-snap`, `08-history`, `09-close`.

If a read is longer than its slot, cut words. Never speed up.

---

## Part 4 — Assemble (20 min)

1. In OpenShot, import the 9 voice files.
2. Add an audio track. Drag `01-framing` so its first word lands at **0:03**.
3. Drag each remaining take so its first word lands at its block's in-time from the table.
4. Play through. If a take overlaps the next one, shorten it or slide it 0.5 s earlier.
5. Music, if you use any: second audio track, volume **0.08–0.12**. If in doubt, skip music.
6. Captions: `View → Docks → Captions`, import `video-assets/captions-fallback.srt`, then fix wording so it matches what you actually said.
7. Check the caption box does not cover the capability badge or any `IN_CLOUD` label.

---

## Part 5 — Export and upload (30 min)

1. `File → Export Video` → MP4, HD 1080p 30 fps, High. Name `lerno-demo.mp4`.
2. Watch the first 3 minutes exactly as YouTube will show it. Sound on, laptop speakers, no headphones.
3. Check: no `.env`, no DevTools, no tokens, no real student data, no extra tabs, end card visible.
4. Upload to YouTube **unlisted**, no password, not made for kids.
5. Copy the URL. Paste it into Devpost. Submit.
6. Do not touch the repo or the submission after that.

---

## Paste bank — copy these on the PC, not the phone

**PASTE 1 — revision notes**

```
Binary search works on a sorted array by comparing the middle element and halving the range. O(log n) time, O(1) space iterative.
```

**PASTE 2 — private pass**

```
Student: Ada Example, matric DEMO/000/000 needs a study plan.
```

**PASTE 3 — tutor question**

```
Explain why binary search is O(log n) and one case where it fails.
```

**PASTE 4 — prospectus**

```
CS101 Introduction to Computing, 3 units. Topics: number systems, algorithms, flowcharts, pseudocode.
CSC201 Data Structures, 3 units. Topics: arrays, linked lists, stacks, queues, trees.
CSC202 Algorithms, 2 units. Topics: sorting, searching, complexity analysis.
```

---

## Stop conditions

Abort and message me if any of these happen:

- The capability badge does **not** say `On-device model unavailable`.
- AI History is empty after sign-in.
- Any shot triggers an error banner instead of a result.
- Total picture-lock duration cannot get under 3:00 without dropping a feature.

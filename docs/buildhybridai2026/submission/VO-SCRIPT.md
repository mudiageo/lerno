# Voiceover script — fallback cut (2:57)

Read this on your phone while the picture-lock plays on the PC. Record **one block at a time**, not one long pass: the phone is both your mic and your teleprompter, so you cannot scroll while the mic is live without taps and thumps landing in the take.

Every line below assumes the capability badge reads **unavailable** and the app falls back to Firebase AI Logic. That is what this machine does. The wording is already honest, so do not add any on-device claim.

## How to record

1. Cut the video and export the picture lock first. Do not narrate before the cut.
2. Set the phone on a stand or against books, ~20 cm away, slightly off to the side of your mouth so plosives do not thump.
3. Quiet room, soft surfaces behind you, fans off. Do Not Disturb on, notifications off.
4. Record 8 seconds as a test. Play it back on the laptop, not the phone speaker.
5. For each block: start recording, wait a beat, read the block once, stop. Scroll. Next block.
6. Name files `01-framing`, `02-lab`, `03-revision`, and so on. If a block flubs, just re-record that block.
7. Import all takes into OpenShot on **A1** and drag each one to its in-point. No lip sync means placement is forgiving: put the first word roughly on time and it reads fine.

Do not read the timestamps, the block numbers, or the `[point at …]` notes aloud.

## The blocks

### 01 — Framing — place at 0:03 (13 s)

> Lerno already helped students with notes, quizzes and past questions. This is its new hybrid layer, built on Firebase AI Logic. Answers on device when possible, in the cloud when needed.

### 02 — Hybrid Lab, signed out — place at 0:16 (16 s)

> This is the Hybrid Lab, signed out, with no account needed. This browser has no on-device model, so the badge says unavailable, and every answer honestly falls back to the cloud, labelled IN_CLOUD.

[point at the capability badge, then the IN_CLOUD label]

### 03 — Revision Pack — place at 0:32 (28 s)

> Revision Pack. I paste my own notes, pick the course and topic, and generate. It comes back as a summary, key terms, and practice questions, with a source badge on each one. Nothing is called on-device unless it actually was. That is the honesty rule for the whole submission.

[let the cards land, scroll once, point at one badge]

### 04 — Private Pass — place at 1:00 (22 s)

> Private Pass. This text has a student name and a matric number in it. Redaction runs in this browser first, with regex, before any cloud call. The output shows only the masked copy, and the counter proves the original never left this tab.

[point at the masked output, then the kept-on-device counter]

### 05 — Instant + Enhanced — place at 1:22 (24 s)

> Instant gives a quick answer. Enhanced goes deeper. Both run the same Private Pass first, so a cloud call only happens when depth is actually needed, and only with redacted text. The label tells you which one you got.

[show the fast answer, then the deeper answer and its badge]

### 06 — Curriculum Bootstrap — place at 1:46 (20 s)

> Curriculum Bootstrap. Paste a prospectus or drop in a PDF, and Lerno reads it into structured courses. Nothing is saved automatically: you edit the preview, then confirm.

[scroll the structured preview once, do not confirm on camera if it is slow]

### 07 — Snap-and-Mark — place at 2:06 (15 s)

> Snap and Mark. Photograph a past question and it marks the working. When the device cannot handle the image, it escalates to the cloud and says so.

[show the marked result and its source label]

### 08 — Signed-in History — place at 2:21 (22 s)

> Signed in with the demo account: AI Tools, then History. Filter by kind, course, or source. Nothing joins the account until you review and save it, and private is the default. Signed out, those packs were cached locally and only sync after review.

[click one filter so the list visibly changes]

### 09 — Close — place at 2:43 (11 s)

> Every judged inference call goes through Firebase AI Logic. The code is Apache-2.0 at github dot com slash mudiageo slash lerno. Thanks for watching.

[hold on the data-saved counter, then cut to the end card]

## Picture-lock timings

| Block         | In   | Out  | Duration |
| ------------- | ---- | ---- | -------- |
| Title card    | 0:00 | 0:03 | 3 s      |
| 01 Framing    | 0:03 | 0:16 | 13 s     |
| 02 Lab        | 0:16 | 0:32 | 16 s     |
| 03 Revision   | 0:32 | 1:00 | 28 s     |
| 04 Private    | 1:00 | 1:22 | 22 s     |
| 05 Instant    | 1:22 | 1:46 | 24 s     |
| 06 Curriculum | 1:46 | 2:06 | 20 s     |
| 07 Snap       | 2:06 | 2:21 | 15 s     |
| 08 History    | 2:21 | 2:43 | 22 s     |
| 09 Close      | 2:43 | 2:54 | 11 s     |
| End card      | 2:54 | 2:57 | 3 s      |

Total **2:57**. That leaves 3 seconds of margin under Devpost's 3:00 review window, so export and check the real duration before uploading.

## Cuts to make in the picture lock

Delete all of these. They are the reason the raw capture feels long:

- Prepare model, download progress, any spinner over 1 second.
- The offline / airplane-mode shot. The badge cannot support it on this machine.
- Typing the login. Sign in before you start recording, or cut straight from the button to the dashboard.
- Loading shimmers after a generate click. Show the click, then cut to the result.
- Any mouse hunting. Rehearse the pointer path once before recording.

## Audio targets

- Voice average around **-16 LUFS**, peaks below **-3 dB**.
- Music, if any, at **0.08–0.12** in OpenShot, roughly 28 dB under the voice. Instrumental and licence-clear, or none.
- Phone mic is fine for this. Consistency matters more than fidelity: same distance and same room for every block, or the joins will sound obvious.

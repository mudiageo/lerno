# Visual shotboard for the Lerno demo video

A storyboard is **not required for Devpost**. This is an OBS cue sheet so you can see the arrangement before recording. Open [`video-storyboard.jpg`](./video-storyboard.jpg) for the one-page contact sheet, then follow the table below while recording.

Target duration: **2:45**. Only the first **3:00** is reviewed. Full recording/narration details are in [`DEMO-SCRIPT.md`](./DEMO-SCRIPT.md), and beginner editing steps are in [`VIDEO-EDITING.md`](./VIDEO-EDITING.md).

![Lerno demo video contact sheet](./video-storyboard.jpg)

## Shot sequence

|   # | Time      | Frame                                                                                                                                                                    | Action                                                                                                                                  | Say / show                                                                                                                                                                                                                                |
| --: | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   1 | 0:00–0:15 | <img src="./screenshots/01-landing.jpg" width="280" alt="Lerno landing page">                                                                                            | Face camera briefly, then show the new landing page.                                                                                    | “Lerno already helped students with notes, quizzes and past questions. This submission is its new Firebase AI Logic hybrid layer: useful work on-device when the network is gone, deeper cloud answers when needed, and always labelled.” |
|   2 | 0:15–0:30 | <img src="./screenshots/02-hybrid-public.jpg" width="280" alt="Public Hybrid AI Lab">                                                                                    | Open `/hybrid` while signed out. Point at the capability badge and the four tabs.                                                       | “No account needed to try this. The badge tells you whether Nano is ready or whether cloud fallback is in use.”                                                                                                                           |
|   3 | 0:30–0:55 | <img src="./screenshots/03-revision-pack.jpg" width="280" alt="Revision Pack tab">                                                                                       | Paste the binary-search note, choose a topic, click **Generate pack**. Point at the `ON_DEVICE` / `IN_CLOUD` label on the result.       | “Revision Pack turns notes into exam-style flashcards. Every answer shows where it ran.”                                                                                                                                                  |
|   4 | 0:55–1:15 | —                                                                                                                                                                        | With the page already loaded, switch DevTools → Network → **Offline**, generate a second pack, reconnect, show the queued/synced state. | “Work that can stay on-device keeps working without a network; cloud-only work waits and syncs when you reconnect.”                                                                                                                       |
|   5 | 1:15–1:30 | <img src="./screenshots/04-private-pass.jpg" width="280" alt="Private Pass redaction">                                                                                   | Paste `Student: Ada Example, matric DEMO/000/000 needs a study plan.` Click **Run Private Pass**.                                       | “Private Pass masks names, emails and IDs locally before any cloud call, and shows what stayed on this device.”                                                                                                                           |
|   6 | 1:30–1:50 | <img src="./screenshots/05-instant-enhanced.jpg" width="280" alt="Instant and Enhanced answers">                                                                         | Paste a study note, click **Answer both ways**. Show the fast answer and the deeper cloud answer.                                       | “Instant and Enhanced use the same question: a quick answer first, then a deeper one only when needed.”                                                                                                                                   |
|   7 | 1:50–2:05 | <img src="./screenshots/07-curriculum.jpg" width="280" alt="Curriculum Bootstrap">                                                                                       | Click **Paste text**, paste a short course list, click **Read curriculum**, show the editable course preview.                           | “Curriculum Bootstrap reads a prospectus into structured courses. Nothing is saved until you review it.”                                                                                                                                  |
|   8 | 2:05–2:15 | <img src="./screenshots/06-snap-and-mark.jpg" width="280" alt="Snap-and-Mark tab">                                                                                       | Show **Snap-and-Mark** with a past-question photo. Point at any `IN_CLOUD` escalation badge.                                            | “Photo marking escalates to the cloud when image understanding is needed, and the badge says so.”                                                                                                                                         |
|   9 | 2:15–2:35 | <img src="./screenshots/09-ai-tools.jpg" width="280" alt="Signed-in AI Tools hub"> <img src="./screenshots/10-ai-history.jpg" width="280" alt="AI history with filters"> | Sign in with the judge account from `DEMO-SCRIPT.md`. Show `/ai-tools`, then `/ai-tools/history` and the kind/course/source filters.    | “Signed-in results join the account only after review. Private is the default; nothing is silently uploaded.”                                                                                                                             |
|  10 | 2:35–2:45 | <img src="./screenshots/11-courses.jpg" width="280" alt="Courses view"> <img src="./screenshots/12-hybrid-signed-in.jpg" width="280" alt="Hybrid Lab signed in">         | Show the **data saved** counter, then the repo footer with `github.com/mudiageo/lerno` and Apache-2.0.                                  | “Every judged inference call goes through Firebase AI Logic. Thanks.”                                                                                                                                                                     |

### If the capability badge says `unavailable`

Skip shot 4 completely. At shot 2 say:

> “This browser has no on-device model, so the app truthfully falls back to Firebase AI Logic cloud and labels it `IN_CLOUD` — that is the hybrid safety behaviour.”

Spend the recovered 20 seconds on Private Pass (shot 5) and the signed-in history filters (shot 9). Never say `ON_DEVICE` while the badge reads `unavailable`.

## Devpost gallery selection

Devpost accepts JPG/PNG/GIF up to **5 MB** each, best at **3:2**, up to **15 images**. All files in [`screenshots/`](./screenshots/) are **1200×800 (3:2)** and under **130 KB**, so you can upload all twelve, but these eight tell the story best:

1. `01-landing.jpg` — new public landing page
2. `02-hybrid-public.jpg` — no account needed, capability badge
3. `03-revision-pack.jpg` — source-labelled generated flashcards
4. `04-private-pass.jpg` — local redaction
5. `05-instant-enhanced.jpg` — fast vs deep answers
6. `07-curriculum.jpg` — prospectus → structured courses
7. `10-ai-history.jpg` — reviewed, private-by-default saves
8. `09-ai-tools.jpg` — signed-in hub

Alternates if you want more: `06-snap-and-mark.jpg`, `08-app-feed.jpg`, `11-courses.jpg`, `12-hybrid-signed-in.jpg`.

## Regenerating the screenshots

From `apps/web`, with the site deployed:

```bash
node capture-media.mjs
```

The script signs in through the public Better Auth API using the same judge account listed in `DEMO-SCRIPT.md`, captures the twelve frames above, and writes them to `docs/buildhybridai2026/submission/screenshots/`. Do not add tokens, `.env` values or real student data to the script.

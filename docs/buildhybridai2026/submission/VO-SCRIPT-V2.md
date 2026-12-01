# Voiceover script v2 — with definition, roadmap and flow

Use this instead of `VO-SCRIPT.md`. Same picture-lock in-points, so the audio drops into the same places. Read each block on its own take with the phone, as before.

What changed:

- The first 13 seconds now say exactly what the app is.
- There is a roadmap: four tools, then the account side.
- Every block opens with a signpost (`First`, `Second`, `Now`) and closes with a "so what".
- The ending calls back to the opening claim.

Do not read the times or the square-bracket notes.

---

### 01 — What Lerno is — at 0:03 (13 s)

> Lerno is a student study app: notes become revision cards, course questions get answered, past-question photos get marked. This submission adds a hybrid AI layer on Firebase AI Logic. Next: four tools, then the account side.

### 02 — Where the lab runs — at 0:16 (16 s)

> Here is the Hybrid Lab, open to anyone, no sign-in. Watch the capability badge: this browser has no on-device model, so the app says unavailable and honestly falls back to the cloud. Every result carries a source label — IN_CLOUD here, ON_DEVICE where supported.

[hover the badge for the full 3 seconds before moving]

### 03 — First, Revision Pack — at 0:32 (28 s)

> First, Revision Pack. I paste lecture notes, choose a course and topic, and generate. Out comes a structured set of cards: a prompt, an answer, and a hint. The label beside the result tells you where it ran. Nothing is presented as on-device unless it really ran there. That rule applies to every tool in this demo — the label is part of the product, not a footnote.

[point at the source badge, then scroll once]

### 04 — Second, Private Pass — at 1:00 (22 s)

> Second, Private Pass, and this is the important one. The text contains a student name and matric number. Redaction happens in this browser, with regex, before any cloud call. The output shows only the masked copy, and this counter records what stayed local. The cloud never sees the original, even when on-device AI is unavailable.

[point at the masked output, then the kept-local counter]

### 05 — Third, Instant + Enhanced — at 1:22 (24 s)

> Third, tutoring. Instant answers fast; Enhanced goes deeper. Both start by running Private Pass, so only redacted text can reach the cloud, and only when depth is needed. Same question, two answers, two labels. You can see exactly which model produced which response — that is what makes the hybrid claim testable.

[3 seconds on Instant, then 3 on Enhanced]

### 06 — Fourth, Curriculum Bootstrap — at 1:46 (20 s)

> Fourth, Curriculum Bootstrap. Paste a prospectus, or upload a PDF, and Lerno extracts structured courses. The summary shows where it ran and what Private Pass kept local. Then you review and edit the rows before anything is saved. Import is not a blind overwrite.

[let the review table sit in frame]

### 07 — Fifth, Snap-and-Mark — at 2:06 (15 s)

> Fifth, Snap-and-Mark. Photograph a past question, give an answer key, and the app marks the working. If image work exceeds what the device can do, it escalates to the cloud and the badge says so. No silent upgrade.

[hold on the verdict and its badges]

### 08 — Now the account side — at 2:21 (22 s)

> Now the account side. Signed in, AI Tools collects these results in History, filterable by kind, course and source. Here is the safety rule: signed out, work is cached on this device. It reaches your account only after you review and choose to save. Private is the default.

[click one filter so the list visibly changes]

### 09 — Close — at 2:43 (11 s)

> Local where possible, cloud when needed, always labelled, never saved without review. Every judged call runs through Firebase AI Logic. Apache-2.0: github.com slash mudiageo slash lerno.

---

## Delivery notes

- Read at a normal, slightly brisk pace. Do not slow down for the numbers — they are the point.
- Each block is written to fit its slot at roughly 150–160 words per minute. If one runs long, **cut the final sentence**, never speed up.
- Keep the same phone distance and room for all nine takes. The joins are obvious if the tone changes.
- Record block 01 twice and use the better one. It is the first thing a judge hears.

## If your picture lock differs

These in-points assume the 2:57 cut from `VO-SCRIPT.md`. If your exported video has different shot lengths, keep the **order** exactly as above and slide each take to the first frame of its matching shot. The words stay the same; only the in-points move.

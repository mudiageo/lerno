# Devpost form fill — Lerno × #BuildHybridAI 2026

Paste-ready copy for the fields shown in the submission form. Verify word limits in the live form before pasting. Do **not** paste secrets, debug tokens, `.env` contents or personal data.

Framing: the judged subject is the **contest-period hybrid upgrade**. Lerno's prior existence is credibility context, not the story — keep the public story roughly 80% new work / 20% context, and put the full before/after breakdown in the judges-only field.

---

## Elevator pitch

### For the live tagline field (120 characters — paste this)

Turn notes into flashcards and exam feedback with on-device AI offline, cloud AI when needed, and visible source labels.

Alternatives if you prefer a different angle (all under 140 characters):

- 116 chars: `Turn notes into flashcards and exam feedback with AI that works offline, keeps data private, and shows where it ran.`
- 104 chars: `Hybrid AI study tools: notes into flashcards offline on-device, deeper in the cloud, private by default.`

### Longer variants if the field is not a short tagline

### One sentence

Lerno turns students' notes into flashcards and exam feedback with Firebase AI Logic — on-device when offline or private, in the cloud when depth is needed, and always labelled.

### Short (~60 words)

Lerno turns notes, past questions and prospectuses into flashcards, quizzes and exam feedback. Built on Firebase AI Logic, it runs inference on-device when offline or privacy-sensitive and in the cloud when depth is needed — with visible `ON_DEVICE` / `IN_CLOUD` badges, private-by-default saves and a study history that belongs to the student.

### Long (~87 words — use if the field allows 100 words)

Lerno turns notes, past questions and course prospectuses into flashcards, quizzes and exam feedback. For #BuildHybridAI, every judged runtime generation call in the Web/Chrome app goes through Firebase AI Logic, with visible `ON_DEVICE` / `IN_CLOUD` badges. Offline Revision Pack works with the page already loaded and the network off, Private Pass redacts identifiers on-device before cloud use, and Curriculum Bootstrap imports PDFs or public Drive links with an editable preview. A shared course context, restored drafts, reviewed private-by-default saves and filtered history make it a complete study flow.

---

## Project Story → About the project (Markdown)

Lerno was already a social learning app used for notes, quizzes and past questions. During the #BuildHybridAI contest I rebuilt its AI layer around Firebase AI Logic so it keeps working when the network doesn't, and so sensitive notes never need to be uploaded wholesale. **This submission is that hybrid upgrade, not the original app.**

### Inspiration

Students study on buses, in hostels and in lecture halls where the connection drops mid-session. Their notes also contain names, matric numbers and other details they should not casually send to a cloud model. Most AI study tools assume a stable connection and a willingness to upload everything. Firebase AI Logic's hybrid mode let me build the opposite: useful work on-device first, cloud only when depth is needed, and a visible label for where each answer actually ran. Because Lerno already had real users, the goal was to add a capability the app genuinely needed rather than build another isolated demo.

### What it does

- **Offline Revision Pack** caches notes locally and generates flashcards with `ONLY_ON_DEVICE` when offline, queueing them locally until the user reviews and saves them (private by default).
- **Private Pass** regex-masks obvious identifiers, then asks the on-device model to remove contextual names and locations before any cloud call. It fails closed when Nano is unavailable.
- **Instant + Enhanced** produces a fast hybrid answer and a deeper cloud answer from the same private-passed question, each with its own source badge.
- **Curriculum Bootstrap** extracts courses from a PDF, public Google Drive link or pasted text, then waits for user confirmation before saving. Original scanned page images are discarded before cloud extraction.
- **Snap-and-Mark** marks a photographed answer on-device and escalates only ambiguous cases to cloud review.
- A shared course context, restored drafts, stage progress with retry, copy/download result actions and filtered AI history make the tools a coherent study flow.

### How I built it

I kept Lerno's existing app shell, Drizzle schema and prompt builders, then added a browser-only Firebase AI Logic client in `apps/web/src/lib/ai/`. It initialises the public Firebase config and App Check, selects explicit inference modes, parses `inferenceSource`, and exposes one `generateWithFirebaseAI()` entry point used by all judged features. Local IndexedDB caching and an aggregate data-saved counter support the offline/privacy story. A reviewed remote function syncs queued packs as private by default, with an explicit choice to share, and saves confirmed courses. The judged experience lives in a public `/hybrid` page and a signed-in `/ai-tools` hub wired into onboarding, Study, Settings and the sidebar.

### Challenges I faced

Firebase AI Logic is a client SDK, so the existing server-side generation jobs could not perform hybrid inference. I moved runtime generation into the web app and left the old provider code in place only as disclosed pre-existing code. On-device web inference needs a browser with built-in Gemini Nano support and a preparatory download from a user gesture, so the UI includes a **Prepare model** control and a truthful capability readout instead of silently pretending to be offline-capable. Structured JSON output had to be constrained enough to work in both modes, and App Check had to be configured with Fraud Defense / reCAPTCHA Enterprise because reCAPTCHA v3 is no longer offered for new keys. I also fixed a production migration failure and a Cloudflare Workers crash caused by constructing an email provider at module scope.

### What I learned

Hybrid AI is not just "cloud with a fallback". It requires capability detection, user-consented model downloads, output constraints that hold in both modes, and honest privacy boundaries. Showing `inferenceSource` builds trust because users can verify the claim. Reviewing generated cards before they enter a shared study deck turned out to matter as much as where inference ran.

### What's next

Add a service worker for full offline reload, expand Snap-and-Mark to batch marking, and feed the queued revision packs into spaced-repetition scheduling. The Tauri v2 mobile companion remains separate and outside this Web/Chrome entry.

---

## Built with (21 tags)

Firebase AI Logic · Firebase App Check · Gemini Nano · Chrome Prompt API · SvelteKit · Svelte 5 · TypeScript · Vite+ · IndexedDB · Drizzle ORM · PostgreSQL · pdfjs-dist · Tailwind CSS · shadcn-svelte · Lucide · Vercel · Cloudflare Workers · Node.js · JavaScript · HTML · CSS

---

## Try it out links

1. https://lerno.mudiageo.tech
2. https://github.com/mudiageo/lerno
3. https://lerno.mudiageo.tech/hybrid
4. https://github.com/mudiageo/lerno/blob/main/LICENSE

## Demo video URL

**Pending** — paste the public YouTube URL here (≤3 min reviewed, public or unlisted with no password).

## Image gallery

Use `lerno-thumbnail.jpg` (1200 × 800, 3:2) from this directory as the primary image. Add screenshots of `/hybrid`, the capability badge, an `ON_DEVICE` revision pack and the `/ai-tools` history page if you have them.

---

## Additional info (judges and organizers)

### Submitter type

Individual _(confirm before submitting)_

### Submitter country of residence

_[Fill in your country of residence — required]_

### Organization name (if applicable)

Leave blank.

### What date did you start this project?

03-20-26 — the date of the repository's first commit (`4ba2496`, "initial commit monorepo setup"), the earliest verifiable start. If you began work before that date, substitute your actual start date.

### Is your project new, or did it exist before Nov 11, 2026?

**It existed before November 11, 2026.**

### If it existed before, explain what already existed and what you built or changed during the submission period.

Lerno existed before 11 Nov 2026 as a social learning platform with authentication, course feeds, communities, spaced-repetition flashcards, mock exams, LiveKit live rooms, gamification, a Drizzle/Postgres schema and Vercel/Cloudflare deployments, plus server-side AI generation in `packages/ai` and `packages/jobs`. That prior work is not presented as new.

During the contest (11–30 Nov 2026) I added the Firebase AI Logic browser client and App Check, moved all judged runtime inference into `apps/web`, built capability detection and `ON_DEVICE` / `IN_CLOUD` badges, the IndexedDB-backed offline Revision Pack, Private Pass redaction, Instant + Enhanced tutoring, PDF/Drive Curriculum Bootstrap, Snap-and-Mark, a data-saved counter, the public `/hybrid` page, and the signed-in `/ai-tools` hub with restored drafts, review-before-sync (private by default), stage progress with retry and filtered AI history. I also added an Apache-2.0 licence and fixed deployment migrations. The old provider packages remain only as disclosed historical code and are not called by the submitted app's inference path.

### Which Platform(s) did you use to build your project?

**Web (Chrome)** only. The Tauri v2 mobile companion is a separate project and is not part of this entry.

### Explain how your project meets the main technology requirement.

Every judged runtime inference call in the submitted Web/Chrome app goes through Firebase AI Logic's browser SDK in `apps/web/src/lib/ai/firebase.ts`. One `generateWithFirebaseAI()` entry point selects explicit modes: `ONLY_ON_DEVICE` for the offline Revision Pack, `PREFER_ON_DEVICE` with cloud fallback for Private Pass and Instant answers, and `ONLY_IN_CLOUD` for enhanced answers and curriculum extraction. Firebase App Check protects the client using a public reCAPTCHA Enterprise (Fraud Defense) site key, and every answer exposes its `inferenceSource` so judges can verify whether it ran on-device or in the cloud. The older Gemini/Anthropic packages remain only as disclosed pre-existing code and are not on the submitted inference path.

### Provide a URL to a working demo, hosted application or test build of your project.

https://lerno.mudiageo.tech

### Testing instructions or credentials the judges need to test your project, if any.

No account is needed for the public hybrid demo: open https://lerno.mudiageo.tech/hybrid directly. Use a current Chrome Desktop build with built-in on-device inference (no browser flag needed). Press **Prepare model** and wait for the capability badge to read ready. For the offline demo, keep the page loaded, turn off the network and generate a Revision Pack: cards are generated with `ONLY_ON_DEVICE` and queued locally until a signed-in user reviews and saves them.

To see the integrated signed-in experience, log in with the public demo account `judge@lerno.app` / `HybridJudge2026!`. It has three courses and saved examples, so `/ai-tools`, the reviewed private-by-default save and `/ai-tools/history` filters (kind, course, source, search) are populated immediately. You can also register your own account.

In browsers without on-device support, tools fall back to Firebase AI Logic cloud inference and are labelled `IN_CLOUD`. Do not enable App Check debug mode in the deployed app.

### Provide a URL to your open-source license within your code repository.

https://github.com/mudiageo/lerno/blob/main/LICENSE

### Eligibility checkboxes

Tick all three: age of majority, eligible jurisdiction, and not an employee/representative/agent of the Promotion Entities.

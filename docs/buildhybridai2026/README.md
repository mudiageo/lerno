# #BuildHybridAI 2026 — Lerno submission work

Working packet for entering the existing Lerno app in the Firebase Hybrid AI Hackathon. The repo-root [`HACKATHON.md`](../../HACKATHON.md) is the visible entry point.

## Status

- Research and official rule capture: **done** (`docs/PROGRAM.md`, `docs/RULES.md`)
- Entrant facts and design decisions: **done** (`docs/DECISIONS.md`)
- Feature spec and build order: **done** (`docs/IMPLEMENTATION-PLAN.md`)
- Firebase AI Logic runtime and all judged features: **implemented** (`apps/web/src/lib/ai/*`, `/hybrid`)
- Existing-app disclosure, description draft, elevator pitch, form fill and 3:2 thumbnail: **done** (`submission/`)
- OSS licence: **done** (root `LICENSE`, root `license: Apache-2.0`)
- Final validation and deployment verification: **done** (`vp check`, both builds, live routes)
- Devpost form: **copy ready** in `submission/DEVPOST-FORM-FILL.md`; still needs the logged-in submit, personal fields and video URL
- YouTube demo: **not recorded** (script in `submission/DEMO-SCRIPT.md`)
- Judge demo account: **seeded and verified live** (`judge@lerno.app` / `HybridJudge2026!`); opt-in idempotent seed in `packages/auth/src/seed/judges.ts`

## Deadline

**30 Nov 2026, 2:00 PM PT / 22:00 UTC.** Fixed. No edits after, and commits pushed after the deadline are not evaluated.

## Directory guide

- `docs/FIREBASE-SETUP.md` — remaining console, App Check, Chrome, domain and runtime verification steps.
- `docs/PROGRAM.md` — official dates, eligibility, prizes, judging criteria, requirements, source URLs.
- `docs/RULES.md` — section-by-section digest of the Official Rules, including the legal terms.
- `docs/DECISIONS.md` — entrant facts and every product/architecture decision made so far.
- `docs/IMPLEMENTATION-PLAN.md` — what to build, in what order, with exact SDK and env details.
- `research/evidence-ledger.csv` — official URLs actually opened, with access date.
- `submission/` — description draft, Devpost answer bank, field-by-field form fill, existing-app disclosure, 3:2 JPEG thumbnail and demo script.

## Continuation note

Anyone picking this up should read `docs/IMPLEMENTATION-PLAN.md` first, then `docs/RULES.md`. Do not stage `AGENTS.md` — it has unstaged line-ending noise only.

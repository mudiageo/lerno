# Reusable prompt for the other hackathon submissions

Copy the prompt below into a fresh agent session in **each project repo**. Replace the `{{...}}` values first.

## Variables to fill

- `{{PROJECT_NAME}}`
- `{{SHORT_SLUG}}`
- `{{PUBLIC_DEMO_URL}}`
- `{{PUBLIC_REPO_URL}}`
- `{{CATEGORY}}` — for example Web/Chrome
- `{{SUBMISSION_DEADLINE_UTC}}`
- `{{EXISTING_APP_START_DATE}}` — use the first in-scope commit date if known
- `{{AI_RUNTIME_RULE}}` — for example “all runtime inference must go through Firebase AI Logic”

## Copy-ready prompt

```text
You are preparing a complete hackathon submission packet for {{PROJECT_NAME}}. The deadline is {{SUBMISSION_DEADLINE_UTC}}. Treat that as a hard freeze: after it, make no edits. Do not submit the Devpost form yourself unless I explicitly ask; prepare copy-ready material and tell me exactly what I must paste and upload.

First, establish ground truth. Read AGENTS.md in the repo root and every relevant package AGENTS.md, package.json scripts, README, vite.config.ts, existing docs, and git history. Identify: the public demo URL, public repo URL, licence, category, runtime AI import/call path, whether the app existed before the eligibility date, and the first in-scope commit date. If anything is unclear or would require invention, ask me instead of guessing.

Work only inside docs/{{SHORT_SLUG}}/submission/. Do not change application code unless I ask. Do not modify AGENTS.md. Never add secrets, .env contents, API keys, App Check debug tokens, reCAPTCHA secret keys, private keys, real student data, or personal data. Public Firebase web config and intentionally public demo credentials are fine.

Create these files:

1. DEVPOST-FORM-FILL.md
   - A tagline of 120 characters or fewer.
   - Two elevator-pitch variants.
   - A concise Markdown story that leads with work done during the contest period. If this is an existing app, keep prior work as credibility context only, roughly 80% new work and 20% context.
   - Built With tags, Try It Out links, testing instructions, additional-info answers, prior-work disclosure, and the exact start date.
   - Explicit category selection: {{CATEGORY}}. Only tick eligible platforms.
   - Note any fields I must fill personally, such as country or submitter type.

2. DEVPOST-ANSWERS.md
   - Answer bank mapped to the judging criteria: implementation, design, impact, and quality of idea.
   - Include the exact runtime architecture and why it satisfies {{AI_RUNTIME_RULE}}.
   - Include privacy, data-save, and failure/fallback behaviour.

3. EXISTING-APP-DISCLOSURE.md
   - Separate pre-existing code from contest-period work by file and feature.
   - Include the first in-scope commit hash and date if available.

4. DESCRIPTION.md
   - A short public description of what the product does and who it helps.

5. Screenshots
   - Capture at least 6 JPG or PNG screenshots at 1200x800 (3:2), each under 5 MB, into screenshots/.
   - Cover the public landing or entry point, the core AI feature, a privacy or source-label detail, a signed-in result view where relevant, and the repo or footer.
   - Use only public pages or the intentionally public demo account. Never capture secrets or real user data.
   - Create GALLERY.md listing the recommended upload order and captions. Devpost allows up to 15 images.

6. Thumbnail
   - Create thumbnail.jpg at exactly 1200x800, JPEG, under 5 MB.
   - Keep it readable at small size and consistent with the product's visual identity.

7. Video package
   - DEMO-SCRIPT.md: a shot-by-shot OBS script targeting 2:45, under 3:00. Include 1920x1080/30 fps, NVENC or x264 veryfast, 6000 kbps, AAC 160 kbps, Window Capture of Chrome, a 10-second playback test, and a disk check.
   - SHOTBOARD.md: a table with time, screenshot, action, and narration for every shot.
   - video-storyboard.jpg: a one-page contact sheet made from the screenshots.
   - video-assets/title-card.png and video-assets/end-card.png at 1920x1080, using the project's existing theme or visual identity.
   - video-assets/captions-primary.srt and, if there is an honest fallback path, video-assets/captions-fallback.srt. Say clearly that captions must be adjusted to match my actual narration.
   - VIDEO-EDITING.md: beginner-friendly Shotcut steps, plus a short OpenShot alternative, export settings, music guidance (quiet instrumental, licence-safe), and a final checklist.
   - The script must never claim on-device behaviour when a capability badge says unavailable. Use a truthful cloud-fallback narration instead.

8. SUBMISSION-CHECKLIST.md
   - Every item I must personally do: record in OBS, edit in Shotcut, upload to YouTube as public or unlisted with no password, paste the URL into Devpost, upload the thumbnail and gallery, fill personal fields, and submit before the deadline.
   - Include a freeze warning and the public URL that must remain available through the required date.

Validation:
- Run `vp check` and `vp build`. If there are platform-specific builds, run them too.
- If `vp test` has known unrelated failures, list them and do not try to fix them unless I ask.
- Live-check the public demo routes with HTTP status checks where possible.
- Verify the public repo has a visible OSS licence and that the submitted runtime contains the required AI import/call.
- Scan the generated packet for secrets, tokens, .env values and PII.
- Commit and push before the deadline, then report the commit hash.

Final report:
- List every file created or changed.
- Give the exact Devpost fields I need to paste.
- State unresolved blockers, especially anything requiring my YouTube account, Firebase console, or personal Devpost profile.
- Do not claim the submission is complete until I confirm the form was submitted.
```

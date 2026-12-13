# CLAUDE.md

## Project

**Training Budget Calculator**: a take-home assignment for KnowledgeCity, a corporate e-learning company whose buyers are L&D and HR teams in MENA. The app is in English and Arabic (right-to-left).

- An **L&D Manager** builds a training plan: team size, courses with a cost per learner and a number of learners, and a budget. They see the total cost, cost per employee, budget used and remaining, employees covered and any overspend, then submit the plan for approval.
- A **Finance/HR Approver** reviews submitted plans and approves them or returns them with a reason.
- Sign-in uses two static demo accounts with role-based access. The demo credentials are public values, not secrets.
- The user directs, reviews, tests and approves. Claude writes the code.

**Deadline:** submission by **4:00 PM Cairo time** (Africa/Cairo, UTC+2), Sunday 13 December 2026. Give every checkpoint in Cairo time:

- slice 6 done by about 1:00 PM Cairo;
- slice 8 checks start by 1:00 PM Cairo at the latest. If slice 6 isn't finished by then, drop the stretch items (S-8, DR-2) and start slice 8 anyway;
- submission by 4:00 PM Cairo.

**Repository:** https://github.com/mohammed-gaber-ramadan/mohammed-gaber-calculator

## Stack

- Vite + React + TypeScript (strict mode)
- Vitest for unit tests, with coverage
- Playwright for end-to-end tests, with `@axe-core/playwright` for accessibility checks
- ESLint for lint and `tsc --noEmit` for the type check
- No backend: plans are stored in the browser's `localStorage`, behind a repository interface

## Architecture

A frontend-only, layered app. Business logic and workflows run in the browser. Each layer depends only on the layers listed before it.

| Layer | Folder | Responsibility | May import |
|---|---|---|---|
| Domain | `src/domain` | Pure functions and types: money in integer minor units, calculations, input validation (Appendix A.1–A.3), plan record types and the `PlanRepository` interface (a type only, so workflow and data can both import it). No I/O, no React, no browser APIs. | nothing outside the domain |
| Workflow | `src/workflow` | Plan status changes, history, role and access rules (A.4, A.5). Depends on the `PlanRepository` interface, never on a storage adapter. | domain |
| Data | `src/data` | `localStorage` adapter implementing `PlanRepository` (re-exports the interface), sample data and reset (DR-1, DR-2). Validates stored data on read. | domain |
| UI | `src/ui` | React screens and components, translations, formatting (A.6), design tokens (GR-3). | domain, workflow, data (through the interface) |

- A backend API must be able to replace the `localStorage` adapter without changing the domain, workflow or UI layers (see S-23).
- Translations live in one place per language. There is no inline `isRTL ? … : …` copy in components.

## Docs are the source of truth

- [docs/app-roles.md](docs/app-roles.md): who uses the app and what each role must never do.
- [docs/jobs-to-be-done.md](docs/jobs-to-be-done.md): why they use it.
- [docs/user-stories.md](docs/user-stories.md): stories S-n, general requirements GR-1 to GR-6, demo requirements DR-1 to DR-3, and **Appendix A**, where every shared rule is defined (calculations, Plan E, input rules, statuses, access, language).

**Never change a rule in code without first updating the doc and telling the user.** If code and docs disagree, stop and ask; don't pick one silently. Appendix A is the only place a rule is defined. Stories and code refer to it and don't restate it.

## Workflow for each slice

1. **Plan mode first.** Propose the slice's plan: stories, files, tests. Wait for the user's approval.
2. **Feature branch** from `main`, for example `slice-1-domain`.
3. **Tests first**, written from the story's acceptance criteria.
4. **Implement** until those tests pass.
5. **Run the full suite**: lint, type check, unit tests with coverage, Playwright with axe, and build. Run it locally, and in CI on the pull request through the GitHub Actions workflow added in slice 0 (`.github/workflows/ci.yml`).
6. **Review the branch** with `/code-review`. Fix every finding or explain why it stands.
7. **Open a pull request** that lists:
   - the stories covered;
   - each criterion mapped to its test;
   - every `/code-review` finding and how it was handled;
   - what was and wasn't verified.
8. **The user reviews the PR and tests the running app.**
9. **Only the user authorises the merge.**

## Definition of Done

A story or requirement is marked **Implemented** in user-stories.md only after every point below passes.

1. Every acceptance criterion maps to at least one automated test. The test name cites the story and criterion, for example `S-4 #3`.
2. Vitest unit tests cover the domain layer at 90% or more, for statements and for branches.
3. Playwright end-to-end tests cover the story in **English and Arabic**, at **desktop (1280 px)** and at **360 px**.
4. axe reports zero serious and zero critical violations on every screen touched, in both languages.
5. The full suite passes as a regression check, not only the new tests.
6. Lint, type check and production build are clean, with no errors and no new warnings.
7. GR-1 to GR-6 are met for the screens touched.
8. CI is green on the PR.
9. README.md is up to date (see the README rule below).
10. Only then is the story's status in user-stories.md updated, in the same PR.

## Rules

- **Never** merge a PR, push to `main`, or force-push without the user's explicit approval in the current session. Approval in an earlier session does not count.
- **No secrets** in the repository. The only credentials are the public demo values in Appendix A.5.
- **Money is never a floating-point number.** Use integer minor units (with `BigInt` for large intermediate results) or a decimal library (A.1).
- **All user-entered text is rendered as text.** No `dangerouslySetInnerHTML` and no building HTML from user input.
- **Timestamps are stored in UTC** as ISO 8601 strings, for example `"2026-12-13T01:09:00.000Z"`. This covers history entries, submission and decision dates, last-updated dates and sample data. They are displayed in the browser's local time zone with `Intl.DateTimeFormat` for the interface language. Sorting uses the stored UTC value (A.6).
- **Report honestly** what was verified and what wasn't. If a test fails or a check was skipped, say so, and include the output.

## README rule

README.md must always cover:

- what the app is and who it is for;
- why this calculator was chosen;
- prerequisites (Node 22.22 or later; Node 20 is end of life and the test tooling needs 22);
- the exact install, start and test commands;
- the live URL, once deployed;
- the AI tool and model used: Claude Code, Opus 5.5;
- any code changed by hand;
- assumptions;
- the public demo credentials (DR-3).

Update it in every PR that changes any of these.

## Session transcripts

Auto-compact is disabled for this project (`DISABLE_AUTO_COMPACT=1` in `.claude/settings.local.json`), so the transcript of each session is kept whole and exported by hand.

The project is worked in the Claude desktop app (Code tab), where the terminal's `/export` command is not available. Export works like this instead:

The brief requires the transcript to be submitted as exported, with nothing changed except removing secrets. So every session keeps two files:

- **`transcripts/session-NN-original.<ext>`: the source of record.** This is the untouched conversation file from the app's Export zip (today `transcript.jsonl`, so `session-NN-original.jsonl`).
  - Before copying it, scan it for passwords, keys and tokens, and for the user's email address, including its domain on its own. Replace each one with a marker such as `[email removed]` or `[email domain removed]`, check that every line is still valid JSON, and tell the user what was removed. Change nothing else.
  - Never include `metadata.json` or the rest of the zip.
- **`transcripts/session-NN.md`: a readable copy** converted by Claude. Its first line is:
  > Readable copy converted by Claude Code. The original export, transcripts/session-NN-original.<ext>, is the source of record.

  It contains:
  - user messages and Claude's replies in full;
  - one line per tool call;
  - no tool output and no internal reasoning;
  - `<system-reminder>` blocks removed;
  - UTC times.

How to export:

1. Export the session with the app's **Export**: the session menu, or Claude's `export_transcript` tool with `"self"`. It writes a zip to the Downloads folder.
2. Unzip it into the scratchpad, never into the repository.
3. Create both files from it.
4. If a later export of the same session is made, refresh both files from it.

- **Session boundary:** before the user runs `/clear` or exits, remind them to export this session, or offer to do it, into `transcripts/session-NN.md`, where NN is the next unused two-digit number in `transcripts/`.
- **Manual compact:** before the user runs `/compact`, remind them to export a separate checkpoint first, to a fresh filename that does not overwrite any existing file, e.g. `transcripts/session-NN-checkpoint-MM.md`.
- Check `transcripts/` for existing files when suggesting a filename; never suggest one that already exists.

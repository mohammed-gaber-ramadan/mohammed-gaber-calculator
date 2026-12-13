# Training Budget Calculator

A bilingual training budget calculator for corporate L&D and HR teams, in English and Arabic (right to left). Built with Claude Code as a take-home assignment for KnowledgeCity.

- **L&D Managers** build a training plan and see what it costs against their budget, then submit it for approval.
- **Finance/HR Approvers** review submitted plans and approve them, or return them with a reason.

[![CI](https://github.com/mohammed-gaber-ramadan/mohammed-gaber-calculator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mohammed-gaber-ramadan/mohammed-gaber-calculator/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-22.22%2B%20%7C%2024.15%2B-339933)
![React](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)

### Why this calculator

- KnowledgeCity sells online training to organisations across MENA.
- The buyer is usually an L&D manager who must justify a training budget to Finance or HR before anything is bought.
- That conversation is about numbers: cost per course and per employee, budget used, employees covered, and any overspend. A calculator that answers these instantly shortens the path from interest to an approved purchase.
- It is built for MENA: English and Arabic, Arabic digits accepted in number fields, and Gulf and Egyptian currencies, including KWD's 3 decimals.
- Two roles share one plan through a draft, submit and decision flow with a full history, which mirrors how a training budget is really approved.
- It could sit on KnowledgeCity's site or in its sales process as a lead tool that helps a prospect build a business case.

## Contents

1. [Screenshots](#screenshots)
2. [Features](#features)
3. [Quick start (Windows)](#quick-start-windows)
4. [Demo accounts](#demo-accounts)
5. [Running the tests](#running-the-tests)
6. [Project structure](#project-structure)
7. [Requirements and story status](#requirements-and-story-status)
8. [How it was built](#how-it-was-built)
9. [CI](#ci)
10. [Assumptions](#assumptions)
11. [Known limitations](#known-limitations)

## Screenshots

Captured from the production build with [scripts/capture-screenshots.mjs](scripts/capture-screenshots.mjs), at 1280 px unless noted.

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/sign-in.png" alt="Sign-in screen"><br><sub>Sign in</sub></td>
    <td width="33%"><img src="docs/screenshots/my-plans.png" alt="My plans list with status and over-budget marker"><br><sub>My plans (L&amp;D Manager)</sub></td>
    <td width="33%"><img src="docs/screenshots/plan-editor.png" alt="Plan editor with the results panel showing an overspend"><br><sub>Plan editor with the budget results</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/approver-awaiting.png" alt="Approver's Awaiting decision list"><br><sub>Awaiting decision (Approver)</sub></td>
    <td><img src="docs/screenshots/approver-review.png" alt="Approver reviewing a submitted plan"><br><sub>Plan review with Approve and Return</sub></td>
    <td><img src="docs/screenshots/how-to-use.png" alt="How to use guide for the L&amp;D Manager"><br><sub>"How to use" guide</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/ar-my-plans.png" alt="My plans in Arabic, right to left"><br><sub>My plans in Arabic (right to left)</sub></td>
    <td><img src="docs/screenshots/ar-plan-editor.png" alt="Plan editor in Arabic, right to left"><br><sub>Plan editor in Arabic</sub></td>
    <td><img src="docs/screenshots/mobile-plan-editor.png" alt="Plan editor at 360 px with the summary bar" width="180"><br><sub>Plan editor at 360 px</sub></td>
  </tr>
</table>

## Features

**For the L&D Manager**

- Enter team size, currency, budget and up to 50 courses, each with a cost per learner and a number of learners.
- See total cost, cost per employee, budget used and remaining, employees covered and any overspend, updated as you type.
- Save a draft, delete a draft, submit for approval, and edit and resubmit a returned plan.
- See every plan with its status, and each plan's full history and return reasons.

**For the Finance/HR Approver**

- See the plans awaiting a decision, oldest first, and the plans already decided.
- Review a plan with the same figures and over-budget warning the manager saw.
- Approve, or return with a reason of 10 to 500 characters.

**For both**

- English and Arabic, with a mirrored right-to-left layout and Western digits.
- A "How to use" guide written for each role.
- Exact money maths: integer minor units with `BigInt`, never floating point.
- Accessible (WCAG 2.1 AA checks with axe) and responsive from 360 px.
- Sample plans on first sign-in.

## Quick start (Windows)

For a new Windows 10 or 11 PC with nothing installed. Run each command in **PowerShell**.

**1. Install Git and Node.js LTS** with winget:

```powershell
winget install --id Git.Git -e --source winget
```

```powershell
winget install --id OpenJS.NodeJS.LTS -e --source winget
```

No winget? Use the manual installers: [Git for Windows](https://git-scm.com/download/win) and [Node.js LTS](https://nodejs.org/en/download).

**2. Close PowerShell and open it again**, so it finds the new programs. Then check them:

```powershell
git --version
```

```powershell
node --version
```

- **Supported Node versions:** 22.22.2 or later in the Node 22 line, or 24.15.0 or later (`package.json` engines: `^22.22.2 || >=24.15.0`). Node 20 is end of life, and Node 23 and 24.0–24.14 are outside the range.
- **Tested on:** Node 22 in CI (the latest 22.x on each run; 22.23.5 in the slice 0 run), and Node 24.20.0 (npm 11.19.0) on the author's Windows PC, where the local timings in this README were measured.
- On 13 December 2026 winget's Node LTS is 26.15.0. It is inside the range but was not tested.

**3. Get the code and install** (about 15 seconds on a fast connection):

```powershell
git clone https://github.com/mohammed-gaber-ramadan/mohammed-gaber-calculator.git
```

```powershell
cd mohammed-gaber-calculator
```

```powershell
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`.

**4. Start the app:**

```powershell
npm run dev
```

Open **http://localhost:5173/** and sign in with a [demo account](#demo-accounts). If port 5173 is busy, Vite picks the next free port and prints the URL. Stop it with Ctrl+C.

**No hosted version.** The app is not deployed; it runs locally with these commands. Everything runs in the browser, so there is no server or database to set up.

To try the production build instead, run `npm run build`, then `npm run preview`, and open http://localhost:4173/.

**5. Run the tests** (optional). See [Running the tests](#running-the-tests).

## Demo accounts

**Public demo credentials, not secret.** The sign-in screen shows them too; choosing an account fills them in.

| Role | Name | Email | Password |
|---|---|---|---|
| L&D Manager | Layla Hassan | `layla.manager@demo.example` | `Demo-Manager-2026` |
| Finance/HR Approver | Omar Saeed | `omar.approver@demo.example` | `Demo-Approver-2026` |

- `.example` is a reserved domain, so no real mailbox is named.
- A third person, Karim Nabil, is a second manager with no sign-in. He owns sample plans that only the Approver sees.

## Running the tests

**1. Install the Playwright browsers once** (a few minutes; it downloads the browsers):

```powershell
npx playwright install chromium webkit
```

For Chromium only, which is all `test:e2e:chromium` needs: `npx playwright install chromium`. Firefox runs in CI only (see below).

**2. Run the tests.** Times were measured on the author's Windows PC.

| Command | What it runs | Time |
|---|---|---|
| `npm test` | Vitest unit tests (399) | about 15 s |
| `npm run test:coverage` | Unit tests with coverage; the domain layer must reach 90% | about 15 s |
| `npm run test:e2e:chromium` | Builds, serves, and runs the Playwright tests with axe on Chromium at 1280 and 360 px, as CI does on a pull request | about 3 min |
| `npm run test:e2e` | The same on Chromium (1280 and 360 px) and WebKit (1280 px) | about 6 min |
| `npm run check` | `lint`, `typecheck`, `test:coverage`, `build` and `test:e2e`, in order; stops at the first failure | about 7 min |

Other commands:

| Command | What it does |
|---|---|
| `npm run lint` | ESLint, including the layer import rules; fails on any warning |
| `npm run typecheck` | TypeScript in strict mode (`tsc --noEmit`) |
| `npm run build` | Production build into `dist/`, with the Content Security Policy |
| `npm run preview` | Serves the production build at http://localhost:4173/ |
| `npm audit --audit-level=high` | Dependency audit. CI runs it; `npm run check` does not |

**Firefox runs in CI only, by default.**

- It doesn't launch on the author's Windows machine (`browserType.launch: spawn UNKNOWN`).
- So `playwright.config.ts` adds the Firefox project only when `CI` is set (as in GitHub Actions) or when `E2E_FIREFOX=1`.
- To include it where it launches, first run `npx playwright install firefox`, then:

```powershell
$env:E2E_FIREFOX='1'; npm run test:e2e
```

## Project structure

```text
src/
  domain/     Pure functions and types: money, calculations, input rules, plan records (no I/O, no React)
  workflow/   Status changes, history, roles and access rules
  data/       localStorage adapter behind the PlanRepository interface, sample data
  ui/         React screens and components, English and Arabic text (i18n/), design tokens (theme/)
e2e/          Playwright end-to-end tests with axe, in English and Arabic
tests/        Repository-wide checks: layer imports, demo credentials, assets and secrets
docs/         Roles, jobs to be done, user stories with Appendix A rules; screenshots/
scripts/      capture-screenshots.mjs (README screenshots; not part of the tests)
transcripts/  Every Claude Code session, as exported and as a readable copy
.github/      CI workflow
```

- Each layer imports only the layers above it in this list; ESLint enforces it.
- A backend API could replace the `localStorage` adapter without changing the domain, workflow or UI layers.

## Requirements and story status

The roles, jobs and stories are in [docs/](docs/):

- [app-roles.md](docs/app-roles.md): who uses the app and what each role must never do.
- [jobs-to-be-done.md](docs/jobs-to-be-done.md): why they use it.
- [user-stories.md](docs/user-stories.md): stories, general and demo requirements, and Appendix A, where every shared rule is defined.

**Implemented** means every acceptance criterion is met and cited by at least one automated test. This table matches [user-stories.md](docs/user-stories.md).

| Item | Title | Status |
|---|---|---|
| S-1 | See total cost and cost per employee as I type | Implemented |
| S-2 | Add, edit and remove courses | Implemented |
| S-3 | See how much of the budget the plan uses | Implemented |
| S-4 | See how many employees the budget covers | Implemented |
| S-5 | See a clear warning when the plan is over budget | Implemented |
| S-6 | Save a plan as a draft and come back to it | Implemented |
| S-7 | Submit a plan for approval | Implemented |
| S-8 | Delete a draft | Implemented |
| S-9 | See all my plans and where each one stands | Implemented |
| S-10 | See why a plan was returned | Implemented |
| S-11 | Edit and resubmit a returned plan | Implemented |
| S-12 | Sign in as the L&D Manager and keep my plans private | Implemented |
| S-13 | Use the app in Arabic or English | Implemented |
| S-14 | See numbers and amounts formatted for my language | Implemented |
| S-15 | See the plans waiting for my decision | Implemented |
| S-16 | Review a submitted plan with all its figures | Implemented |
| S-17 | Approve a plan | Implemented |
| S-18 | Return a plan with a reason | Implemented |
| S-19 | See a plan's full history | Implemented |
| S-20 | Sign in as the Approver with access to decisions only | Implemented |
| S-21 | Review plans in Arabic or English | Implemented |
| S-22 | Sign in with real accounts (planned) | Not implemented: planned for a later version |
| S-23 | Share plans through a backend (planned) | Not implemented: planned for a later version |
| S-24 | Include VAT and discounts in the cost (planned) | Not implemented: planned for a later version |
| S-25 | Withdraw a submitted plan (planned) | Not implemented: planned for a later version |
| GR-1 | "How to use" guide for each role | Implemented |
| GR-2 | Responsive layout | Implemented |
| GR-3 | Visual design inspired by KnowledgeCity | Implemented |
| GR-4 | Accessibility (WCAG 2.1 AA) | Implemented |
| GR-5 | Performance | Implemented (the 50-course speed check; Lighthouse is now GR-7) |
| GR-6 | Security | Implemented |
| GR-7 | Lighthouse audit (planned) | Not implemented: Lighthouse audit of 90 or more, planned; not run in this version |
| DR-1 | Sample plans on first sign-in | Implemented |
| DR-2 | Reset demo data | Not implemented: stretch item, cut to keep time for the final checks |
| DR-3 | Show the demo credentials | Implemented |

### Final checks (slice 8, 13 December 2026)

| Check | Result |
|---|---|
| Every acceptance criterion of S-1 to S-21, GR-1 to GR-6, DR-1 and DR-3 cited by at least one test | Yes |
| axe on every screen and dialog, both languages, at 360, 768 and 1280 px | 0 serious, 0 critical |
| No horizontal scrolling at 360, 768 and 1280 px and at the 200% zoom stand-in, both languages | Passed |
| Every control at least 44 × 44 px on a 360 px touch screen, both languages | Passed after one fix: the plan-name links in the lists were 24–30 px tall |
| Keyboard only: sign in, build, save, delete, submit, guide, language, approve, return, sign out | Passed in both languages |
| `npm audit --audit-level=high` | 0 vulnerabilities |
| Secret scan of all 61 commits on every branch (`git log -p --all`) for GitHub, Anthropic/OpenAI, AWS, Slack and Google keys and private-key headers | No findings, with the same patterns run separately over `transcripts/` too; the author's email domain appears nowhere |
| `tests/repoChecks.test.ts` (GR-3 #3, GR-6 #1) on every run | The only images are this app's screenshots in `docs/screenshots/`; no KnowledgeCity branding; no key-shaped strings outside `transcripts/`; the only passwords in the app code are the two demo values |
| Lighthouse (now GR-7) | Not run; planned |

## How it was built

- **AI tool and model:** Claude Code in the Claude desktop app (Code tab), with Opus 5.5 at medium effort. The author directed, reviewed, tested and approved; Claude wrote the code.
- **Code changed by hand:** None.
- **Time spent:** the AI build ran across 10 Claude Code sessions ([transcripts](#transcripts) below). The author spent about 8 hours planning, reviewing, steering, testing by hand and approving the work.
- **Process:**
  1. Each slice is planned first and approved by the author.
  2. It is built on its own branch, with tests written from the acceptance criteria.
  3. It is reviewed with `/code-review` and checked by CI on a pull request.
  4. Every PR is opened from the author's GitHub account, and the author reviews and merges each one. Claude never merges. (For PR #1, Claude ran `gh pr create` in the author's terminal at the author's request; the author opened PR #2 on GitHub.)

### Transcripts

Every Claude Code session is in [transcripts/](transcripts/):

- `session-NN-original.jsonl` is the original export from the Claude desktop app.
- `session-NN.md` is a readable copy converted by Claude.
- Email addresses and domains were replaced with `[email removed]` (or `[email domain removed]` for a domain on its own). Nothing else was changed.

| Session | What it covered |
|---|---|
| [01](transcripts/session-01.md) | Requirements: roles, jobs to be done, user stories and Appendix A rules, delivery order, CLAUDE.md governance |
| [02](transcripts/session-02.md) | Slice 0: Vite + React + TypeScript setup, layers and lint rules, design tokens, i18n with right-to-left, CSP, tests and CI (PR #1) |
| [03](transcripts/session-03.md) | Slice 1: exact money, calculations and input rules in the domain layer, with unit tests (PR #2) |
| [04](transcripts/session-04.md) | Slice 2: plan repository with the `localStorage` adapter, status workflow and access rules, sample data (PR #3) |
| [05](transcripts/session-05.md) | Slice 3: sign-in, sign-out, role access with hash routes, demo credentials on the sign-in screen (PR #4) |
| [06](transcripts/session-06.md) | Slice 4: calculator screens (S-1 to S-5, S-14), plan period as a date range, storage schema version 2 (PR #5) |
| [07](transcripts/session-07.md) | Slice 5: save, submit, list and resubmit plans (S-6, S-7, S-9, S-10, S-11), conflict detection, leave prompt (PR #6) |
| [08](transcripts/session-08.md) | Slice 6: Approver lists, plan review, approve and return (S-15 to S-19) (PR #7) |
| [09](transcripts/session-09.md) | Slice 7: "How to use" guide for each role (GR-1), Arabic end to end (S-13, S-21), delete a draft (S-8) (PR #8) |
| [10](transcripts/session-10.md) | Slice 8: final checks (768 px, 200% zoom, 44 px touch targets, keyboard only, secret scan, audit), statuses, README and screenshots (PR #9) |
| 11 | Housekeeping: added the session 10 transcript (PR #10) and this final README note. Its transcript is included. |

## CI

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on Node 22: `node-version: 22` takes the latest 22.x on each run (22.23.5 in the slice 0 run). Local runs used Node 24.20.0. Its steps:

1. `npm ci`
2. Lint and type check
3. Unit tests with coverage
4. Build
5. Install the Playwright browsers
6. End-to-end tests with axe
7. Dependency audit (`npm audit --audit-level=high`)

Which browsers run depends on the trigger:

| Trigger | End-to-end projects | Why |
|---|---|---|
| Pull request | `chromium-1280` and `chromium-360` (only Chromium is installed) | Covers both languages at desktop and phone width (Definition of Done #3) and keeps PR checks short |
| Push to `main` | Every project: Chromium, Firefox and WebKit at 1280 px, Chromium at 360 px | Full cross-browser regression after each merge |
| Manual run (Actions → CI → Run workflow) | Every project, as on `main` | To check a branch in every browser before merging |

- The full runs on `main` are not PR checks, so they never block a pull request.
- A problem that shows only in Firefox or WebKit is found on `main` after the merge. To catch it earlier, start a manual run on the branch.
- Before slice 5, every pull request ran all four projects and took about 15 minutes (15m12s and 14m15s on the last two green slice 4 runs).
- **GR-5 speed check:** the 50-course test checks every figure in every project. It measures the update time (GR-5 #1: 100 ms; 200 ms in CI) on `chromium-1280` only, so the limit is always checked in the same browser.
- **Layout and keyboard checks (slice 8):** `e2e/layout.spec.ts` and `e2e/keyboard.spec.ts` set their own viewport sizes, so they run in `chromium-1280` only, on pull requests and on `main`. Each runs in English and Arabic. They cover:
  - 768 px (GR-2 #1);
  - 44 × 44 px controls on a 360 px touch screen (GR-2 #3);
  - a 640 × 400 viewport standing in for 200% zoom at 1280 px (GR-4 #6);
  - a keyboard-only run through every action in GR-4 #2.

## Assumptions

**Storage and data**

- No backend: plans are stored in the browser's `localStorage`, behind a repository interface that a backend API could replace.
- Each plan has its own key, `tbc.plan.<id>`, so one damaged plan can't stop the others from loading.
- `tbc.schemaVersion` (currently `2`) is written with the data. If the app finds a version it doesn't know, it reports that storage can't be used and changes nothing.
- Version 1 plans (free-text period) are migrated the first time the app reads storage: every plan is kept, its period text is replaced by empty period dates, and version 2 is written. A plan that could not be read before stays as it is.
- `tbc.sampleLoaded` records when the sample plans were loaded, so they load only once. `tbc.language` holds the language choice and is kept by a demo-data reset.
- Demo people (Appendix A.5): Layla Hassan (L&D Manager), Omar Saeed (Finance/HR Approver) and Karim Nabil (a second manager with no sign-in, who owns sample plans). Sample plan dates are set relative to when the samples are first loaded.

**Sign-in and addresses**

- Two static demo accounts demonstrate role-based access; they are not real security.
- The email is matched after trimming spaces and ignoring case; the password must match exactly (Appendix A.5 #9).
- `tbc.session` holds the signed-in person's id until sign-out, and a demo-data reset keeps it.
- Addresses use hash routes (`#/plans`, `#/plans/<id>`, `#/approvals`, `#/approvals/decided`), so the app works on any static host without server rewrite rules.

**Money, numbers and text**

- One currency per plan: SAR, AED, QAR, KWD, EGP or USD. No VAT or discounts.
- Both languages use Western digits (0 to 9).
- Money is exact: amounts are `BigInt` counts of the currency's minor unit (halalas, fils), never floating-point numbers. Results are rounded only for display, half up ([src/domain](src/domain/), Appendix A.1).
- Number fields accept Western or Arabic-Indic digits, "," or "٬" as the thousands separator (in groups of 3 only), and "." or "٫" as the decimal point, with a digit on both sides. Whole-number fields (team size, learners) take no decimal point. Details are in Appendix A.3 of [user-stories.md](docs/user-stories.md).
- When you leave a number field it shows Western digits and thousands separators, keeping the decimals you typed (`١٢٠٠` becomes `1,200`; `12.50` stays `12.50`). Figures always use the currency's decimal places.
- Text length limits count Unicode code points after trimming spaces, so an Arabic letter or an emoji counts as one character.

**Plan editor**

- Figures update on every keystroke (New plan is `#/plans/new`).
- A field's message first appears when you leave a field you changed, then updates as you type.
- A message caused by another field (learners above a lowered team size, too many decimals after a currency change) appears at once on any field that holds a value (Appendix A.3 #2).
- Save draft and Submit for approval sit below the courses.
- A plan's period is a start and an end date from the browser's date picker. They are stored as ISO calendar dates (`2027-01-01`) with no time or time zone, so they read the same everywhere. The plan shows them as a range, for example "1 January – 31 March 2027". The date picker's own look, including its digits, comes from the browser.
- Below 768 px a bar at the bottom of the editor keeps the total cost and an over-budget marker in view, with a "See results" button. The page keeps room below its content, so a focused field is never hidden behind it.
- Going over budget, or back within it, is announced to screen readers once, after typing pauses for half a second.

**Saving and submitting (S-6, S-7, S-11)**

- Save needs only a valid plan name; Submit needs every field.
- Either one shows every message that blocks it at once and moves focus to the first such field (Appendix A.3 #2).
- The first save of a new plan moves to the plan's own address (`#/plans/<id>`) and replaces the New plan address, so Back doesn't return to an empty form.
- Submitting a new plan that was never saved creates it and submits it in one step.
- A Submitted or Approved plan is shown read-only, with its history.
- **Unsaved changes (S-6 #7):** leaving a plan inside the app (a link, Back or Forward, or Sign out) asks "Leave without saving? Your changes will be lost." Reloading or closing the tab shows the browser's own warning, because browsers don't allow custom text there.
- **A plan changed elsewhere (S-6 #9):** if the plan was saved in another tab after you opened it, your save or submit is refused, your entries stay on screen, and a Reload button loads the latest version.

**Lists**

- **My plans (S-9):** newest first by the stored UTC last-updated time (S-14 #6), with a status filter. A row's period and total show "—" while that part of a draft is incomplete.
- **Approver lists (S-15):** "Awaiting decision" (`#/approvals`) lists Submitted plans, oldest submission first. "Decided" (`#/approvals/decided`) lists Approved and Returned plans, most recent decision first. Both sort by the stored UTC time.
- A Decided row shows the status and decision date in place of the submission date. An over-budget row shows "Over budget by 26.7%".

**Approve and return (S-17, S-18)**

- Approve asks for confirmation in a dialog.
- Return opens a panel on the plan page, not a dialog, so the language switch stays reachable while you type a reason.
- The reason counter counts characters after trimming spaces (Appendix A.3 #7). The reason's message appears when you leave the field, and confirming always shows it.
- A pasted reason over 500 characters isn't cut off; it shows the message and can't be confirmed.
- A typed, unconfirmed reason counts as unsaved, so leaving asks first (S-18 #7).
- If the plan is no longer Submitted, Approve or Return shows "This plan is no longer waiting for a decision." If it is still Submitted but changed, it says the plan was changed and the decision wasn't saved. Nothing changes in either case, and Reload loads the latest version.
- After a decision the Approver stays on the plan, now read-only. The back link goes to the list the plan is in now.
- The Approver's history includes the plan's "Created" entry, the same history the manager sees (S-19 #1).

**Guide, delete and reset**

- **How to use (GR-1):** a header button, shown only when signed in, opens a guide for the signed-in role in a dialog: 5 steps, then a tip on signing in as the other demo person. The tip sits under the steps rather than being a sixth step, because GR-1 allows 3 to 5 steps. The guide opens over the current screen, so nothing typed is lost; Esc or Close returns focus to the button.
- **Delete a draft (S-8):** a Draft opened in the editor has a "Delete draft" button that asks "Delete this draft? This cannot be undone." Deleting returns to My plans with "Draft deleted" and replaces the plan's address in the browser history. There is no delete control in the list; plans in other statuses have none anywhere.
- **Reset demo data (DR-2) is not implemented.** It was a stretch item, cut to keep time for the final checks. To start again, clear the site's storage in the browser (all `tbc.` keys); the sample plans load at the next sign-in.

**Language and design**

- All interface text comes from [src/ui/i18n/ar.ts](src/ui/i18n/ar.ts) and [en.ts](src/ui/i18n/en.ts); a missing Arabic key fails the type check.
- The Arabic wording uses one term for each concept (for example إرسال for submit throughout).
- End-to-end tests check every Arabic screen for leftover English interface text and Arabic-Indic digits.
- Names, reasons, amounts and dates are each shown in their own reading direction.
- The visual design is inspired by KnowledgeCity's public website (palette and typography). No KnowledgeCity logo or asset is used.

## Known limitations

- **No hosted version and no backend.** Plans live in one browser's `localStorage`, so a manager and an Approver must use the same browser to see each other's work. Sharing plans through a server is planned story S-23.
- **Sign-in is a client-side demo only.** It shows role-based access; it is not real security.
  - The sign-in is kept in `localStorage` (`tbc.session`). Anyone who edits it in the browser's developer tools can act as the other demo person.
  - The credentials are public by design (DR-3).
  - Real authentication with organisation accounts is planned story S-22 in [user-stories.md](docs/user-stories.md).
- **Reset demo data (DR-2) is not built.** Clear the site's storage to start again.
- **Lighthouse was not run.** In slice 8 the Lighthouse criterion moved out of GR-5 (performance) into a new planned item, GR-7, so GR-5 now covers only the 50-course speed check. This change to the requirements doc was made at the author's request.
- 'Employees covered' shows how many employees the budget could cover at the plan's cost per employee. It is budget capacity, not the number of employees actually enrolled; a clearer label is a planned improvement.
- **Not verified:**
  - a real 200% browser zoom (a 640 × 400 viewport stands in for it);
  - real touch devices;
  - real screen readers (announcements are checked through the live regions in tests);
  - Firefox on the author's machine (it runs in CI on `main`);
  - Node 26, the current winget LTS (tested on Node 22 in CI and Node 24.20.0 locally).

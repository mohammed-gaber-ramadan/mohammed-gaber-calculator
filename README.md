# Training Budget Calculator

A bilingual (English and Arabic, right to left) training budget calculator for corporate L&D and HR teams. Built with Claude Code as a take-home assignment for KnowledgeCity.

## What it is and who it is for

- **L&D Managers** build a training plan: team size, courses with a cost per learner and a number of learners, and a budget. They see the total cost, cost per employee, budget used and remaining, employees covered and any overspend, then submit the plan for approval.
- **Finance/HR Approvers** review submitted plans and approve them, or return them with a reason.

The roles, their jobs and every user story are in [docs/](docs/): [app-roles.md](docs/app-roles.md), [jobs-to-be-done.md](docs/jobs-to-be-done.md) and [user-stories.md](docs/user-stories.md).

## Why this calculator

KnowledgeCity sells online training to organisations across MENA. The buyer is usually an L&D manager who must justify a training budget to Finance or HR before anything is bought. That conversation is about numbers: cost per course and per employee, budget used, employees covered, and any overspend. A calculator that answers these instantly shortens the path from interest to an approved purchase.

I built it for MENA: English and Arabic with a right-to-left layout, number fields that accept Arabic digits, and Gulf and Egyptian currencies, including KWD's 3 decimals. The money maths is exact, with no rounding drift, and every figure updates as you type. Two roles, the L&D manager and the Finance/HR approver, share one plan through a draft, submit and decision flow with a full history, which mirrors how a training budget is really approved.

It could sit on KnowledgeCity's site or in its sales process as a lead tool that helps a prospect build a business case.

## Prerequisites

- **Node.js 22.22 or later** (`package.json` allows `^22.22.2` or `>=24.15.0`). Node 20 is end of life, and the test tooling needs 22. Verified on 22.23.5, which includes npm 10.9.9.
- Git, to clone the repository.
- **Only for the end-to-end tests:** Playwright's browsers. Download them once, after installing:

  ```bash
  npx playwright install chromium firefox webkit
  ```

  On Linux, add `--with-deps` to install the system libraries the browsers need, as CI does.

## Install and run

```bash
git clone https://github.com/mohammed-gaber-ramadan/mohammed-gaber-calculator.git
cd mohammed-gaber-calculator
npm ci
npm run dev
```

`npm ci` installs the exact versions in the committed `package-lock.json`. `npm run dev` starts the app at http://localhost:5173. If that port is busy, Vite uses the next free port and prints the URL. Sign in with one of the [demo accounts](#demo-credentials).

To run the production build instead: `npm run build`, then `npm run preview` (http://localhost:4173).

**No hosted version.** The app is not deployed; it runs locally with the commands above. Everything is in the browser, so there is no server or database to set up.

## Tests and checks

| Command | What it does |
|---|---|
| `npm run lint` | ESLint, including the layer import rules; fails on any warning |
| `npm run typecheck` | TypeScript in strict mode (`tsc --noEmit`) |
| `npm test` | Vitest unit tests |
| `npm run test:coverage` | Unit tests with coverage (domain layer must reach 90%) |
| `npm run build` | Production build into `dist/` (adds the Content Security Policy) |
| `npm run preview` | Serve the production build at http://localhost:4173 |
| `npm run test:e2e` | Builds the app, serves it, and runs the Playwright end-to-end tests with axe: Chromium and WebKit at 1280 px, Chromium at 360 px, and Firefox at 1280 px in CI (see below). Needs the Playwright browsers. |
| `npm run test:e2e:chromium` | The same end-to-end tests on Chromium only, at 1280 px and 360 px: what CI runs on a pull request. Needs only the Chromium browser. |
| `npm run check` | Runs `lint`, `typecheck`, `test:coverage`, `build` and `test:e2e`, in that order, and stops at the first failure. Needs the Playwright browsers. |

**Firefox runs in CI only, by default.** It doesn't launch on the author's Windows machine (`browserType.launch: spawn UNKNOWN`), so `playwright.config.ts` adds the Firefox project only when `CI` is set (as it is in GitHub Actions) or when `E2E_FIREFOX=1`. Locally, `npm run test:e2e` and `npm run check` run Chromium at 1280 and 360 px and WebKit. To include Firefox on a machine where it launches:

```bash
E2E_FIREFOX=1 npm run test:e2e
```

In PowerShell: `$env:E2E_FIREFOX='1'; npm run test:e2e`.

### Dependency audit

CI runs the dependency audit as its own step. `npm run check` does not include it. To run it locally:

```bash
npm audit --audit-level=high
```

### Continuous integration

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on Node 22 (22.23.5 in the slice 0 run). Its steps are: `npm ci`, lint, type check, unit tests with coverage, build, Playwright browser install, end-to-end tests, then the dependency audit. Which browsers run depends on what triggered it:

| Trigger | End-to-end projects | Why |
|---|---|---|
| Pull request | `chromium-1280` and `chromium-360` (Chromium only is installed) | Covers both languages at desktop and phone width (Definition of Done #3) and keeps PR checks short |
| Push to `main` | Every project: Chromium, Firefox and WebKit at 1280 px, Chromium at 360 px | Full cross-browser regression after each merge |
| Manual run (Actions → CI → Run workflow) | Every project, as on `main` | To check a branch in every browser before merging |

The full runs on `main` are not PR checks, so they never block a pull request. A problem that shows only in Firefox or WebKit is found on `main` after the merge; to catch it earlier, start a manual run on the branch.

Before slice 5, every pull request ran all four projects and took about 15 minutes (15m12s and 14m15s on the last two green slice 4 runs).

**GR-5 speed check:** the 50-course test checks every figure in every project, but measures the update time (GR-5 #1, 100 ms; 200 ms in CI) on `chromium-1280` only, so the limit is always checked in the same browser.

**Layout and keyboard checks (slice 8):** `e2e/layout.spec.ts` and `e2e/keyboard.spec.ts` set their own viewport sizes, so they run in `chromium-1280` only, on pull requests and on `main`. They cover 768 px (GR-2 #1), 44 × 44 px controls on a 360 px touch screen (GR-2 #3), a 640 × 400 viewport standing in for 200% zoom at 1280 px (GR-4 #6), and a keyboard-only run through every action in GR-4 #2, each in English and Arabic.

## Final checks (slice 8, 13 December 2026)

| Check | Result |
|---|---|
| Every acceptance criterion of S-1 to S-21, GR-1 to GR-6, DR-1 and DR-3 cited by at least one test | Yes |
| axe on every screen and dialog, both languages, at 360, 768 and 1280 px | 0 serious, 0 critical |
| No horizontal scrolling at 360, 768 and 1280 px and at the 200% zoom stand-in, both languages | Passed |
| Every control at least 44 × 44 px on a 360 px touch screen, both languages | Passed after one fix: the plan-name links in the lists were 24–30 px tall |
| Keyboard only: sign in, build, save, delete, submit, guide, language, approve, return, sign out | Passed in both languages |
| `npm audit --audit-level=high` | 0 vulnerabilities |
| Secret scan of all 61 commits on every branch (`git log -p --all`) for GitHub, Anthropic/OpenAI, AWS, Slack and Google keys and private-key headers | No findings, with the same patterns run separately over `transcripts/` too; the author's email domain appears nowhere |
| `tests/repoChecks.test.ts` (GR-3 #3, GR-6 #1) on every run | No image, icon or font file in the repository; no KnowledgeCity branding; no key-shaped strings outside `transcripts/`; the only passwords in the app code are the two demo values |
| Lighthouse (now GR-7) | Not run; planned |

## Demo credentials

**Public demo credentials, not secret.** They are shown on the sign-in screen too, where choosing an account fills them in.

| Role | Name | Email | Password |
|---|---|---|---|
| L&D Manager | Layla Hassan | `layla.manager@demo.example` | `Demo-Manager-2026` |
| Finance/HR Approver | Omar Saeed | `omar.approver@demo.example` | `Demo-Approver-2026` |

`.example` is a reserved domain, so no real mailbox is named.

## Story status

This table matches the statuses in [user-stories.md](docs/user-stories.md). Implemented means every acceptance criterion is met and cited by at least one automated test.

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

## Known limitations

- **No hosted version and no backend.** Plans live in one browser's `localStorage`, so a manager and an Approver must use the same browser to see each other's work. Sharing plans through a server is planned story S-23.
- Sign-in is a client-side demo only. It shows role-based access; it is not real security.
- The sign-in is kept in the browser's `localStorage` (`tbc.session`). Anyone who edits it in the browser's developer tools can act as the other demo person.
- The credentials are public by design (DR-3).
- Real authentication with organisation accounts is a planned story, S-22 in [user-stories.md](docs/user-stories.md).
- **Reset demo data (DR-2) is not built.** Clear the site's storage to start again.
- **Lighthouse was not run.** In slice 8 the Lighthouse criterion moved out of GR-5 (performance) into a new planned item, GR-7, so GR-5 now covers only the 50-course speed check. This was a change to the requirements doc, made at the author's request.
- **Not verified:** a real 200% browser zoom (a 640 × 400 viewport stands in for it), real touch devices, real screen readers (announcements are checked through the live regions in tests), and Firefox on the author's machine (it runs in CI on `main`).

## How it was built

- **AI tool and model:** Claude Code in the Claude desktop app (Code tab), with Opus 5.5 at medium effort. The author directed, reviewed, tested and approved; Claude wrote the code.
- **Code changed by hand:** None.
- **Time spent:** _to be filled in by the author_.
- **Process:** each slice is planned first and approved by me, built on its own branch with tests written from the acceptance criteria, reviewed with `/code-review`, and checked by CI on a pull request. Every PR is opened from my GitHub account, and I review and merge each one myself. Claude never merges. (For PR #1, Claude ran `gh pr create` in my terminal at my request; I opened PR #2 on GitHub.)

## Transcripts

Every Claude Code session is in [transcripts/](transcripts/). Each `session-NN-original.jsonl` is the original export from the Claude desktop app, and each `session-NN.md` is a readable copy converted by Claude. Email addresses and domains were replaced with `[email removed]` (or `[email domain removed]` for a domain on its own); nothing else was changed.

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
| 10 | Slice 8: final checks (768 px, 200% zoom, 44 px touch targets, keyboard only, secret scan, audit), statuses, README (the slice 8 PR). Its transcript is added in a small follow-up PR after that one. |

## Assumptions

- No backend: plans are stored in the browser's `localStorage`, behind a repository interface that a backend API could replace.
- Each plan is stored under its own key, `tbc.plan.<id>`, so one damaged plan can't stop the others from loading. `tbc.schemaVersion` (currently `2`; version 1 data is migrated, see below) is written with the data; if the app finds a version it doesn't know, it reports that storage can't be used and changes nothing. `tbc.sampleLoaded` records when the sample plans were loaded, so they load only once. `tbc.language` holds the language choice and is kept by a demo-data reset.
- Demo people (Appendix A.5): Layla Hassan (L&D Manager), Omar Saeed (Finance/HR Approver) and Karim Nabil (a second manager with no sign-in, who owns sample plans). Sample plan dates are set relative to when the samples are first loaded.
- Sign-in uses two static demo accounts. They demonstrate role-based access; they are not real security. The email is matched after trimming spaces and ignoring case; the password must match exactly (Appendix A.5 #9). `tbc.session` holds the signed-in person's id until sign-out, and a demo-data reset keeps it.
- Addresses use hash routes (`#/plans`, `#/plans/<id>`, `#/approvals`, `#/approvals/decided`), so the app works on any static host without server rewrite rules.
- One currency per plan: SAR, AED, QAR, KWD, EGP or USD. No VAT or discounts.
- Both languages use Western digits (0 to 9).
- Money is exact: amounts are held as `BigInt` counts of the currency's minor unit (halalas, fils), never as floating-point numbers. Results are rounded only for display, half up ([src/domain](src/domain/), Appendix A.1).
- Number fields accept Western or Arabic-Indic digits, "," or "٬" as the thousands separator (in groups of 3 only), and "." or "٫" as the decimal point, with a digit on both sides. Whole-number fields (team size, learners) take no decimal point. Details are in Appendix A.3 of [user-stories.md](docs/user-stories.md).
- Text length limits count Unicode code points after trimming spaces, so an Arabic letter or an emoji counts as one character.
- **Plan editor** (New plan, `#/plans/new`): figures update on every keystroke. A field's message first appears when you leave a field you changed, then updates as you type; a message caused by another field (learners above a lowered team size, too many decimals after a currency change) appears at once on any field that holds a value (Appendix A.3 #2). Save draft and Submit for approval sit below the courses.
- A plan's period is a start date and an end date, chosen with the browser's date picker and stored as ISO calendar dates (`2027-01-01`), with no time of day or time zone, so they read the same everywhere. The plan shows them as a range, for example "1 January – 31 March 2027". Plans saved before this change (`tbc.schemaVersion` 1, when the period was free text) are migrated the first time the app reads storage: every plan is kept, its period text is replaced by empty period dates, and version 2 is written. A plan that could not be read before stays as it is. The date picker's own look, including its digits, comes from the browser.
- **Saving and submitting (S-6, S-7, S-11):** Save needs only a valid plan name; Submit needs every field. Either one shows every message that blocks it at once and moves focus to the first such field (Appendix A.3 #2). The first save of a new plan moves to the plan's own address (`#/plans/<id>`) and replaces the New plan address, so Back doesn't return to an empty form. Submitting a new plan that was never saved creates it and submits it in one step. A Submitted or Approved plan is shown read-only, with its history.
- **Unsaved changes (S-6 #7):** leaving a plan inside the app (a link, Back or Forward, or Sign out) asks "Leave without saving? Your changes will be lost." Reloading or closing the tab shows the browser's own warning, because browsers don't allow custom text there.
- **A plan changed elsewhere (S-6 #9):** if the plan was saved in another tab after you opened it, your save or submit is refused, your entries stay on screen, and a Reload button loads the latest version.
- **My plans (S-9):** newest first by the stored UTC last-updated time (S-14 #6), with a status filter. A row's period and total show "—" while that part of a draft is incomplete.
- **Approver lists (S-15):** "Awaiting decision" (`#/approvals`) lists Submitted plans, the oldest submission first; "Decided" (`#/approvals/decided`) lists Approved and Returned plans, the most recent decision first. Both sort by the stored UTC time. A Decided row shows the status and decision date in place of the submission date. An over-budget row shows "Over budget by 26.7%".
- **Approve and return (S-17, S-18):** Approve asks for confirmation in a dialog. Return opens a panel on the plan page, not a dialog, so the language switch stays reachable while you type a reason. The reason counter counts characters after trimming spaces (Appendix A.3 #7). The reason's message follows the same timing as other fields: it appears when you leave the field, and confirming always shows it. A pasted reason over 500 characters isn't cut off; it shows the message and can't be confirmed. A typed, unconfirmed reason counts as unsaved, so leaving asks first (S-18 #7).
- **A plan that changed after the Approver opened it:** if it is no longer Submitted, Approve or Return shows "This plan is no longer waiting for a decision."; if it is still Submitted but changed, it says the plan was changed and the decision wasn't saved. Nothing changes in either case, and Reload loads the latest version. After a decision the Approver stays on the plan, now read-only. The back link goes to the list the plan is in now.
- The Approver's history includes the plan's "Created" entry, the same history the manager sees (S-19 #1).
- **How to use (GR-1):** a "How to use" button in the header, shown only when signed in, opens a guide for the signed-in role in a dialog: 5 steps, then a tip on signing in as the other demo person to see their side. The tip sits under the steps rather than being a sixth step, because GR-1 allows 3 to 5 steps. The guide opens over the current screen, so nothing typed in a plan is lost; Esc or Close returns focus to the button.
- **Delete a draft (S-8):** a Draft opened in the editor has a "Delete draft" button that asks "Delete this draft? This cannot be undone." Deleting returns to My plans with "Draft deleted" and replaces the plan's address in the browser history. There is no delete control in the plan list itself; plans in any other status have none anywhere.
- **Reset demo data (DR-2) is not implemented.** It was a stretch item and was cut to keep time for the final checks. To start again, clear the site's storage in the browser (all `tbc.` keys); the sample plans load at the next sign-in.
- **Arabic:** all interface text comes from [src/ui/i18n/ar.ts](src/ui/i18n/ar.ts) and [en.ts](src/ui/i18n/en.ts); a missing Arabic key fails the type check. The Arabic wording uses one term for each concept (for example إرسال for submit throughout). End-to-end tests check every Arabic screen for leftover English interface text and Arabic-Indic digits. Names, reasons, amounts and dates are each shown in their own reading direction.
- When you leave a number field it is shown with Western digits and thousands separators, keeping the decimals you typed (`١٢٠٠` becomes `1,200`; `12.50` stays `12.50`). Figures always use the currency's decimal places.
- Below 768 px a bar at the bottom of the plan editor keeps the total cost and an over-budget marker in view, with a "See results" button; the page keeps room below its content so a focused field is never hidden behind it.
- Going over budget, or back within it, is announced to screen readers once, after typing pauses for half a second.
- The visual design is inspired by KnowledgeCity's public website (palette and typography). No KnowledgeCity logo or asset is used.

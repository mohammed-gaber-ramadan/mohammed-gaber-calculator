# Training Budget Calculator

A bilingual (English and Arabic, right to left) training budget calculator for corporate L&D and HR teams. Built with Claude Code as a take-home assignment for KnowledgeCity.

## What it is and who it is for

- **L&D Managers** build a training plan: team size, courses with a cost per learner and a number of learners, and a budget. They see the total cost, cost per employee, budget used and remaining, employees covered and any overspend, then submit the plan for approval.
- **Finance/HR Approvers** review submitted plans and approve them, or return them with a reason.

The roles, their jobs and every user story are in [docs/](docs/): [app-roles.md](docs/app-roles.md), [jobs-to-be-done.md](docs/jobs-to-be-done.md) and [user-stories.md](docs/user-stories.md).

## Why this calculator

> _Draft by Claude, for the author to edit._

KnowledgeCity's buyers are L&D and HR teams in the Middle East and North Africa. Before they buy training, they have to answer two questions: what will it cost, and does it fit the budget? A training budget calculator answers both. It turns the question into a real workflow between two roles: a manager who proposes and an approver who decides. It also exercises the details that matter in the region: exact money in several Gulf currencies (including KWD's 3 decimal places), and a full Arabic, right-to-left interface.

## Prerequisites

- **Node.js 22.23.5**, the version verified in the slice 0 CI run. It includes npm 10.9.9.
- **Only for the end-to-end tests:** Playwright's browsers. Download them once, after installing:

  ```bash
  npx playwright install chromium firefox webkit
  ```

  On Linux, add `--with-deps` to install the system libraries the browsers need, as CI does.

## Quick start

```bash
npm ci
npm run dev
```

`npm ci` installs the exact versions in the committed `package-lock.json`. `npm run dev` starts the app at http://localhost:5173. If that port is busy, Vite uses the next free port and prints the URL.

## Tests and checks

| Command | What it does |
|---|---|
| `npm run lint` | ESLint, including the layer import rules; fails on any warning |
| `npm run typecheck` | TypeScript in strict mode (`tsc --noEmit`) |
| `npm test` | Vitest unit tests |
| `npm run test:coverage` | Unit tests with coverage (domain layer must reach 90%) |
| `npm run build` | Production build into `dist/` (adds the Content Security Policy) |
| `npm run preview` | Serve the production build at http://localhost:4173 |
| `npm run test:e2e` | Builds the app, serves it, and runs the Playwright end-to-end tests with axe: Chromium, Firefox and WebKit at 1280 px, and Chromium at 360 px. Needs the Playwright browsers. |
| `npm run check` | Runs `lint`, `typecheck`, `test:coverage`, `build` and `test:e2e`, in that order, and stops at the first failure. Needs the Playwright browsers. |

### Dependency audit

CI runs the dependency audit as its own step. `npm run check` does not include it. To run it locally:

```bash
npm audit --audit-level=high
```

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on every pull request, on Node 22 (22.23.5 in the slice 0 run). Its steps are: `npm ci`, lint, type check, unit tests with coverage, build, Playwright browser install, end-to-end tests, then the dependency audit.

## Live URL

Not deployed yet.

## Demo credentials

Added in slice 3 (DR-3), labelled "Public demo credentials, not secret".

## How it was built

- **AI tool and model:** Claude Code (desktop app, Code tab), Opus 5.5. The author directed, reviewed, tested and approved; Claude wrote the code.
- **Code changed by hand:** none so far.
- **Transcripts:** every session is in [transcripts/](transcripts/), as the original export and a readable copy.

## Assumptions

- No backend: plans are stored in the browser's `localStorage`, behind a repository interface that a backend API could replace.
- Sign-in uses two static demo accounts. They demonstrate role-based access; they are not real security.
- One currency per plan: SAR, AED, QAR, KWD, EGP or USD. No VAT or discounts.
- Both languages use Western digits (0 to 9).
- Money is exact: amounts are held as `BigInt` counts of the currency's minor unit (halalas, fils), never as floating-point numbers. Results are rounded only for display, half up ([src/domain](src/domain/), Appendix A.1).
- Number fields accept Western or Arabic-Indic digits, "," or "٬" as the thousands separator (in groups of 3 only), and "." or "٫" as the decimal point, with a digit on both sides. Whole-number fields (team size, learners) take no decimal point. Details are in Appendix A.3 of [user-stories.md](docs/user-stories.md).
- Text length limits count Unicode code points after trimming spaces, so an Arabic letter or an emoji counts as one character.
- The visual design is inspired by KnowledgeCity's public website (palette and typography). No KnowledgeCity logo or asset is used.

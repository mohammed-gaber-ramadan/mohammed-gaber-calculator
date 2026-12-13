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

- Node.js 22.22 or later (Node 24 works too). Node 20 is end of life, and the test tooling needs Node 22.
- npm (comes with Node).

## Install, start and test

```bash
npm install
npm run dev            # start the app at http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run lint` | ESLint, including the layer import rules; fails on any warning |
| `npm run typecheck` | TypeScript in strict mode |
| `npm test` | Vitest unit tests |
| `npm run test:coverage` | Unit tests with coverage (domain layer must reach 90%) |
| `npm run build` | Production build into `dist/` (adds the Content Security Policy) |
| `npm run preview` | Serve the production build at http://localhost:4173 |
| `npx playwright install chromium firefox webkit` | One-time download of the browsers for the end-to-end tests |
| `npm run test:e2e` | Playwright end-to-end tests with axe, on the production build: Chromium, Firefox and WebKit at 1280 px, and Chromium at 360 px |
| `npm run check` | All of the above in order, as CI runs them |

CI runs the same checks on every pull request ([.github/workflows/ci.yml](.github/workflows/ci.yml)), plus `npm audit --audit-level=high`.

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
- The visual design is inspired by KnowledgeCity's public website (palette and typography). No KnowledgeCity logo or asset is used.

# App Roles

The Training Budget Calculator has two roles. Each one is a different person in a corporate L&D purchase, usually in a MENA organization buying e-learning for a team. One person prepares and justifies a training spend. The other decides whether the organization commits to it.

Each user signs in with one of two static demo accounts. The account sets the role, and the role sets what the user can see and do. Both roles can sign out at any time.

No plan data is reachable without signing in, including through a direct URL. Anyone who is not signed in, or who has signed out, sees only the sign-in screen. Opening the address of a plan or of any other screen takes them there instead. A signed-in user who opens the address of a screen meant for the other role does not see that screen's data.

## L&D Manager

An **L&D Manager** is the person responsible for developing a team or department, such as a learning and development lead or a training coordinator in HR. They have a training need, a list of candidate courses with per-learner prices, and a budget they were given or expect to get. Before any money is committed, they have to show Finance or HR what the training will cost and how far the budget goes.

They can:

- create a training plan with a name, a period (a start date and an end date, for example 1 January to 31 March 2027), a currency (SAR, AED, QAR, KWD, EGP or USD), a team size, a budget, and one or more courses, each with a name, a cost per learner and a number of learners;
- see the total cost, the cost per employee (total cost ÷ team size), the budget used and remaining, how many employees the budget covers, and the overspend amount and percentage when the plan is over budget;
- save a plan as a Draft, edit it, delete it while it is a Draft, and submit it for approval;
- see all of their own plans with each plan's current status and full status history, including every return reason;
- edit and resubmit a plan that was Returned;
- open a short "How to use" guide written for the L&D Manager;
- switch the interface between English and Arabic (right-to-left);
- sign out.

They must never:

- approve or return any plan, including their own;
- edit a plan while it is Submitted or after it is Approved;
- delete a plan that is not a Draft;
- submit a plan with invalid input, such as a missing or non-positive price, a learner count above the team size, or a course name over 100 characters;
- see or change plans that belong to another manager, including the sample plans of the second demo manager.

## Finance/HR Approver

A **Finance/HR Approver** is the person who controls spending on people development, such as a finance business partner, an HR budget owner or an HR director. They do not build training plans. They receive plans from managers and decide whether the organization commits the money. They need to see quickly what is being asked for, whether it fits the budget, and what happened in earlier review rounds.

They can:

- see every plan that has been submitted, from every manager (including the second demo manager), with the same figures the manager sees, including the over-budget warning with the overspend amount and percentage;
- see each plan's full status history, with the actor, timestamp and return reason of every round;
- approve a Submitted plan;
- return a Submitted plan to its manager with a reason of 10 to 500 characters;
- open a short "How to use" guide written for the Finance/HR Approver;
- switch the interface between English and Arabic (right-to-left);
- sign out.

They must never:

- create, edit, submit or delete a plan, or change any figure in one;
- see a plan that is still a Draft;
- approve or return a plan that is not Submitted, including one that is already Approved or Returned;
- return a plan without a reason, or with a reason shorter than 10 or longer than 500 characters.

## How the two roles differ

| | L&D Manager | Finance/HR Approver |
|---|---|---|
| Goal | Build a credible plan and get it approved | Commit only spending that is justified and affordable |
| Works with | Their own plans, from first draft to approval | Plans other people submit |
| Changes plan figures | Yes, while the plan is a Draft or Returned | Never |
| Decides on a plan | Never | Approves it or returns it with a reason |
| Sees Drafts | Their own only | Never |

## Demo data (applies to both roles)

On first sign-in the app contains a few sample plans in different statuses (Draft, Submitted, Approved and Returned), so both roles have something to work with straight away.

The samples belong to two managers: the signed-in demo L&D Manager and a second manager who has no sign-in in this version. The second manager's plans make two rules testable: the demo L&D Manager never sees them, and the Approver sees the ones that have been submitted.

A **Reset demo data** action, for either role, to go back to that starting set is specified (DR-2) but not built in this version. To start again, clear the site's storage in the browser; the sample plans load at the next sign-in. Either way it is a demo convenience only: in a production version, resetting data would not be available to either role.

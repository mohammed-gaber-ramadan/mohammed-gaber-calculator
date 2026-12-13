# User Stories

These stories describe how the Training Budget Calculator helps each role in [app-roles.md](app-roles.md) get the jobs in [jobs-to-be-done.md](jobs-to-be-done.md) done. Every story names the job it serves, and every job names its role.

Format: "As a [role], I want [capability], so that [benefit]." Acceptance criteria use "Given [starting state], when [action], then [observable result]".

**Status** says what the app does today: Implemented or Not implemented. Implemented means every acceptance criterion is met and has at least one automated test that cites it (for example `S-4 #3`). An item that is Not implemented says why. Statuses were last checked in slice 8, on 13 December 2026.

> **Rule: a story is marked Implemented only when it meets all of its own acceptance criteria and also general requirements GR-1 to GR-6.**

**Uses** names the items in [Appendix A](#appendix-a-shared-definitions) that a story relies on: the calculations, the worked example Plan E, the input rules, the plan statuses, the accounts and access rules, and the language and formatting rules. Those rules are defined only in the appendix. A story's acceptance criteria give concrete test cases for them but do not restate them.

## L&D Manager stories

### S-1: See total cost and cost per employee as I type

**Serves:** J-1 · **Status:** Implemented

**Uses:** A.1, A.2, A.3, A.6

As an L&D Manager, I want to enter a team size, a currency and courses with a cost per learner and a number of learners, and see the total cost and cost per employee update as I type, so that I know what the training will cost before I propose it.

**Acceptance criteria**

1. Given a new plan, when I enter the courses and team size of Plan E, then I see Course A cost "SAR 30,000.00", Course B cost "SAR 8,000.00", total cost "SAR 38,000.00" and cost per employee "SAR 1,520.00", without pressing any button.
2. Given Plan E, when I change Course B's learners from 10 to 20, then the total cost changes to "SAR 46,000.00" and the cost per employee to "SAR 1,840.00".
3. Given team size 3 and one course costing 1,000.00 × 1 learner, when the figures update, then the total cost shows "SAR 1,000.00" and the cost per employee shows "SAR 333.33".
4. Given currency KWD, when I enter a cost per learner of 12.345, then it is accepted and shown with 3 decimal places. When I enter 12.3456, then I see "Use at most 3 decimal places for KWD." and the figures show "—".
5. Given team size 1 and one course costing 0.01 × 1 learner, when the figures update, then total cost and cost per employee both show "SAR 0.01".
6. Given courses costing 0.10 × 1 learner and 0.20 × 1 learner, when the total is calculated, then a domain unit test finds it equal to exactly 0.30 (30 halalas), not 0.30000000000000004.
7. Given team size 100,000 and 50 courses each costing 1,000,000 × 100,000 learners, when the figures update, then total cost shows "SAR 5,000,000,000,000.00" and cost per employee shows "SAR 50,000,000.00", with no scientific notation and no rounding error.
8. Given I clear the team size, or enter a team size of 0, 100,001, 2.5 or "abc", when I leave the field, then I see "Team size must be a whole number from 1 to 100,000." and the figures show "—".
9. Given a cost per learner of 0, -5, 1,000,000.01 or "abc", when I leave the field, then I see "Cost per learner must be greater than 0 and at most 1,000,000." and the figures show "—". Given 1,000,000 exactly, then it is accepted.
10. Given team size 25, when I enter 26 learners for a course, then I see "Learners must be a whole number from 1 to 25 (the team size)." Given 25, then it is accepted.
11. Given Plan E, when I lower the team size to 20, then Course A's learners field (25) shows the learners error and the figures show "—". When I then set Course A's learners to 20, then the error goes away and the figures update.
12. Given I type "١٢٠٠" into a cost per learner field, when I leave the field, then it shows "1,200" and the figures are calculated with 1,200.
13. Given a plan in SAR with a course costing 12.50, when I change the currency to KWD, then the amounts I typed are kept as typed, the amount fields are labelled KWD, and the course costs and figures are shown with 3 decimal places in KWD. Given a plan in KWD with a course costing 12.345, when I change the currency to SAR, then that field shows "Use at most 2 decimal places for SAR." until I correct it.

### S-2: Add, edit and remove courses

**Serves:** J-1 · **Status:** Implemented

**Uses:** A.2, A.3

As an L&D Manager, I want to add, edit and remove courses in a plan, so that I can compare different course mixes before I settle on one.

**Acceptance criteria**

1. Given a new plan, when it opens, then it has one empty course row.
2. Given a plan with 1 course, when I add a course, then a new empty row appears below it, and keyboard focus moves to its name field.
3. Given Plan E, when I remove Course B, then the row disappears and the total cost changes to "SAR 30,000.00".
4. Given a plan with exactly 1 course, when I look at that row, then its remove control is disabled, because a plan needs at least one course.
5. Given a plan with 50 courses, when I look at the add control, then it is disabled and I see "A plan can have at most 50 courses."
6. Given a course name of exactly 100 characters, when I leave the field, then it is accepted. Given 101 characters, then I see "Course name must be 100 characters or fewer."
7. Given a course name of only spaces, when I leave the field, then I see "Course name is required."
8. Given a course name containing `<b>Excel</b>` or Arabic text, when it is displayed anywhere in the app, then it appears exactly as typed, as text.

### S-3: See how much of the budget the plan uses

**Serves:** J-2 · **Status:** Implemented

**Uses:** A.1, A.2, A.3

As an L&D Manager, I want to enter a budget and see how much of it the plan uses and how much remains, so that I know how much room I have before I ask for money.

**Acceptance criteria**

1. Given Plan E with a budget of 40,000, when the figures update, then I see budget used "SAR 38,000.00 (95.0%)" and remaining "SAR 2,000.00".
2. Given Plan E with a budget of exactly 38,000, then I see budget used "100.0%", remaining "SAR 0.00", and no over-budget warning.
3. Given a budget of 1,000,000,000 and a total cost of 0.01, when the figures update, then budget used shows "<0.1%" and remaining shows "SAR 999,999,999.99".
4. Given a budget of 0, -1, 1,000,000,000.01 or "abc", when I leave the field, then I see "Budget must be greater than 0 and at most 1,000,000,000." and the budget figures show "—". Given 1,000,000,000 exactly, then it is accepted.
5. Given an empty budget and valid courses, when the figures update, then total cost and cost per employee are still shown, and budget used, remaining, covered and overspend show "—".
6. Given currency SAR, when I enter a budget of 40,000.555, then I see "Use at most 2 decimal places for SAR."

### S-4: See how many employees the budget covers

**Serves:** J-2 · **Status:** Implemented

**Uses:** A.1, A.2

As an L&D Manager, I want to see how many employees the budget covers at the plan's cost per employee, so that I know whether the whole team can be trained or how many people I would have to leave out.

**Acceptance criteria**

1. Given Plan E with a budget of 30,000, when the figures update, then I see "19 of 25 employees covered".
2. Given Plan E with a budget of 40,000, when the figures update, then I see "25 of 25 employees covered", not 26.
3. Given team size 3, one course costing 100.00 × 1 learner and a budget of 66.66, when the figures update, then I see "1 of 3 employees covered". This is calculated exactly as ⌊66.66 × 3 ÷ 100⌋ = ⌊1.9998⌋ = 1; using the rounded cost per employee of 33.33 would wrongly give 66.66 ÷ 33.33 = 2.
4. Given a budget smaller than the cost per employee, for example Plan E with a budget of 1,000, when the figures update, then I see "0 of 25 employees covered".
5. Given team size 100,000, 50 courses each costing 1,000,000 × 100,000 learners and a budget of 1,000,000,000, when the figures update, then I see "20 of 100,000 employees covered".

### S-5: See a clear warning when the plan is over budget

**Serves:** J-2 · **Status:** Implemented

**Uses:** A.1, A.2

As an L&D Manager, I want a clear warning with the overspend amount and percentage when the plan costs more than the budget, so that I can decide whether to cut courses or learners, or ask for more money.

**Acceptance criteria**

1. Given Plan E with a budget of 30,000, when the figures update, then I see a warning "Over budget by SAR 8,000.00 (26.7%)", marked with an icon and text as well as colour.
2. Given Plan E with a budget of 38,000, then no warning is shown.
3. Given Plan E with a budget of 37,999.99, then I see "Over budget by SAR 0.01 (<0.1%)".
4. Given the over-budget warning is shown, when I reduce Course B's learners until the total cost is within the budget, then the warning disappears straight away.
5. Given team size 100,000, 50 courses each costing 1,000,000 × 100,000 learners and a budget of 1,000,000,000, then I see "Over budget by SAR 4,999,000,000,000.00 (499,900.0%)".
6. Given the warning appears or disappears, when I use a screen reader, then the change is announced once.

### S-6: Save a plan as a draft and come back to it

**Serves:** J-3 · **Status:** Implemented

**Uses:** A.3, A.4

As an L&D Manager, I want to save a plan as a draft with a name and a period (a start and an end date), and reopen it later, so that I can prepare a complete request over more than one sitting.

**Acceptance criteria**

1. Given a new plan named "Sales onboarding" for the period 1 January 2027 to 31 March 2027, when I save it, then I see "Draft saved", the plan appears in my plan list with status Draft, and its history has one entry, "Created", with my name and the time.
2. Given a saved draft, when I sign out, sign in again and open it, then every field shows exactly what I saved.
3. Given a draft with an empty plan name, when I save, then I see "Plan name is required." and nothing is saved.
4. Given a draft with some empty course fields, when I save, then it is saved, and the empty fields are still empty when I reopen it.
5. Given a draft with a field holding an invalid value, such as 26 learners for a team of 25, when I save, then I see "Fix the highlighted fields before saving." and nothing is saved.
6. Given an end date before the start date, when I leave the end date, then I see "End date must be on or after the start date."
7. Given I have unsaved changes, when I try to leave the plan, then I am asked "Leave without saving? Your changes will be lost." Choosing to stay keeps all my entries. This covers leaving inside the app: a link, the browser's Back or Forward button, or signing out. Reloading the page or closing the tab shows the browser's own warning instead, because browsers do not allow a custom message there.
8. Given the browser's storage is full or unavailable, when I save, then I see "Your plan could not be saved. Your entries are still here; try again." and everything I entered stays on screen. If a new plan is saved but its submit then fails, I land on the saved Draft and see "Draft saved, but it could not be submitted. Try submitting again."
9. Given I opened a plan and it was then changed elsewhere (for example, saved in another tab), when I save or submit it, then I see "This plan was changed elsewhere after you opened it, so your changes weren't saved. Copy anything you need, then reload to see the latest version." with a Reload button, nothing is saved, and everything I entered stays on screen (A.4 #1).

### S-7: Submit a plan for approval

**Serves:** J-3 · **Status:** Implemented

**Uses:** A.1, A.3, A.4

As an L&D Manager, I want to submit a complete plan for approval, so that the person who controls the budget can decide on it.

**Acceptance criteria**

1. Given a valid draft within budget, when I submit it, then its status changes to Submitted, I see "Plan submitted for approval", its history gains a "Submitted" entry with my name and the time, and the plan is shown read-only.
2. Given a valid draft that is over budget by SAR 8,000.00 (26.7%), when I submit it, then I am asked "This plan is over budget by SAR 8,000.00 (26.7%). Submit it anyway?". Confirming submits it. Cancelling leaves it a Draft, with nothing changed.
3. Given a draft with an empty or invalid field, or with no budget, when I submit, then nothing is submitted, I see "Fix the highlighted fields before submitting.", every field with a problem is marked, and focus moves to the first one.
4. Given I fix the problems after a failed submit, when I submit again, then it is submitted.
5. Given a Submitted plan, when I open it, then I cannot change any field, and no save, submit or delete control is shown.
6. Given I submit a plan with unsaved changes, when it is submitted, then the submitted version includes those changes.

### S-8: Delete a draft

**Serves:** J-5 · **Status:** Implemented

**Uses:** A.4

As an L&D Manager, I want to delete a draft I no longer need, so that my list holds only requests that are still relevant.

**Acceptance criteria**

1. Given a Draft, when I choose delete, then I am asked "Delete this draft? This cannot be undone." Confirming removes it from my list and I see "Draft deleted". Cancelling keeps it.
2. Given a Submitted, Approved or Returned plan, when I open it or look at it in my list, then no delete control is shown.
3. Given a deleted draft's address, when I open it, then I see "Plan not found".

### S-9: See all my plans and where each one stands

**Serves:** J-5 · **Status:** Implemented

**Uses:** A.1, A.4, A.5, A.6

As an L&D Manager, I want a list of all my plans with their status and key figures, so that I know where each request stands without opening each one.

**Acceptance criteria**

1. Given I have plans in each status, when I open my plan list, then each row shows the plan name, period, total cost in the plan's currency, status and last-updated date, newest first.
2. Given a plan is over budget, then its row shows an over-budget marker.
3. Given I can filter by status, when I choose Returned, then I see only my Returned plans. When I choose All, then I see all of them again.
4. Given I have no plans, when I open the list, then I see "You have no plans yet." and a way to create one.
5. Given the second demo manager has plans in every status, when I open my list, then none of their plans appear.
6. Given a plan name of 100 characters, when it is shown in the list at 360 px wide, then it wraps or is shortened with "…" and the full name is available, with no horizontal scrolling.

### S-10: See why a plan was returned

**Serves:** J-4 · **Status:** Implemented

**Uses:** A.4, A.6

As an L&D Manager, I want to see the reason a plan was returned, together with its full history, so that I know exactly what to fix.

**Acceptance criteria**

1. Given a plan the Approver returned with the reason "Reduce Course A learners to 15 and resubmit", when I open it, then that reason is shown at the top of the plan with the Approver's name and the date and time.
2. Given a plan returned twice, when I open its history, then both returns are listed in order, each with its own reason, actor and time.
3. Given a reason containing line breaks or `<script>` text, when it is shown, then line breaks are kept and the text appears exactly as written, as text.

### S-11: Edit and resubmit a returned plan

**Serves:** J-4 · **Status:** Implemented

**Uses:** A.3, A.4

As an L&D Manager, I want to edit a returned plan and submit it again, so that I can address the Approver's concerns without starting over.

**Acceptance criteria**

1. Given a Returned plan, when I open it, then every field can be edited, and the latest return reason stays visible while I edit.
2. Given I save changes to a Returned plan, then it stays Returned, and the changes are kept.
3. Given a valid Returned plan, when I resubmit it, then its status changes to Submitted, and its history gains a "Resubmitted" entry, while the earlier entries are kept.
4. Given a Returned plan with an invalid field, when I resubmit, then nothing is submitted and I see "Fix the highlighted fields before submitting."
5. Given a Returned plan that is still over budget, when I resubmit, then I see the same over-budget confirmation as in S-7.

### S-12: Sign in as the L&D Manager and keep my plans private

**Serves:** J-6 · **Status:** Implemented

**Uses:** A.5

As an L&D Manager, I want to sign in to my own account, see only my own plans, and sign out when I am done, so that no one else can see or change my team's figures from my session.

**Acceptance criteria**

1. Given the demo L&D Manager credentials, when I sign in, then I land on my plan list, and my name and role are shown in the header.
2. Given a wrong email or password, when I sign in, then I see "Email or password is incorrect.", the email stays filled in, the password field is cleared, and I am not signed in. Correcting it and signing in again works.
3. Given an empty email or password, when I sign in, then I see "Enter your email and password."
4. Given I am signed in, when I reload the page, then I am still signed in on the same screen.
5. Given I am signed in, when I sign out, then I land on the sign-in screen. Using the browser's Back button does not show any plan data.
6. Given I am not signed in, when I open the address of a plan or of any other screen directly, then I see the sign-in screen and no plan data.
7. Given the address of one of the second manager's plans, when I open it while signed in as the L&D Manager, then I see "Plan not found" and none of its data.
8. Given I am signed in as the L&D Manager, when I open the address of an Approver screen, then I see "You don't have access to this page." and a link back to my plan list.

### S-13: Use the app in Arabic or English

**Serves:** J-7 · **Status:** Implemented

**Uses:** A.6

As an L&D Manager, I want to switch the whole interface between English and Arabic, with the layout mirrored for Arabic, so that I can work in the language I read best.

**Acceptance criteria**

1. Given the interface is in English, when I switch to Arabic, then every label, message, status, date and guide is shown in Arabic, the page direction is right-to-left, and the page's language is set to Arabic.
2. Given I switch language while editing a plan, then every value I entered is kept, including unsaved values.
3. Given I chose Arabic, when I reload the page, sign out, or sign in again, then the interface is still in Arabic.
4. Given a first visit from a browser whose preferred language is Arabic, then the interface starts in Arabic. Otherwise it starts in English.
5. Given the interface is in Arabic, then direction icons such as back arrows are mirrored, but numbers, amounts and plan codes still read left to right.
6. Given a course name in English inside the Arabic interface, or a name in Arabic inside the English interface, then it is shown in its own reading direction without mixing up punctuation.

### S-14: See numbers and amounts formatted for my language

**Serves:** J-7 · **Status:** Implemented

**Uses:** A.1, A.2, A.6

As an L&D Manager, I want amounts, percentages and dates formatted for the interface language, using Western digits, so that I can read figures the way my region writes them.

**Acceptance criteria**

1. Given Plan E in English, then the total cost is shown as "SAR 38,000.00".
2. Given Plan E in Arabic, then the total cost uses Western digits (0–9), Arabic thousands and decimal formatting, and the Arabic currency name or symbol for SAR, as produced by the browser's standard number formatting for Arabic with Latin digits.
3. Given any currency, then the number of decimal places matches that currency: 3 for KWD, 2 for SAR, AED, QAR, EGP and USD.
4. Given the interface is in Arabic, then no Arabic-Indic digits (٠–٩) appear anywhere in figures, dates or counters.
5. Given a history entry stored as "2026-12-13T01:09:00.000Z", when a unit test formats it in English with the time zone set to Africa/Cairo, then it shows 13 December 2026, 03:09. With the time zone set to Asia/Riyadh, it shows 13 December 2026, 04:09. The stored value is the same in both cases.
6. Given two plans last updated at "2026-12-12T23:30:00.000Z" and "2026-12-13T00:15:00.000Z", when my list is sorted newest first, then the second one comes first in every time zone, even where both show the same local date.

---

## Finance/HR Approver stories

### S-15: See the plans waiting for my decision

**Serves:** J-8 · **Status:** Implemented

**Uses:** A.1, A.4, A.5, A.6

As a Finance/HR Approver, I want a list of the plans waiting for my decision, with their key figures, so that I can deal with them in time and in a sensible order.

**Acceptance criteria**

1. Given plans submitted by both managers, when I sign in, then I land on "Awaiting decision", which lists every Submitted plan, the oldest submission first. Each row shows the plan name, manager name, period, total cost, budget and submission date.
2. Given a submitted plan is over budget, then its row shows an over-budget marker with the overspend percentage.
3. Given I open "Decided", then I see every Approved and Returned plan, the most recent decision first, sorted by the stored UTC decision time (A.6 #6).
4. Given a manager has Draft plans, then none of them appear in either list.
5. Given no plans are awaiting a decision, then I see "No plans are waiting for your decision."
6. Given I approve or return a plan, when I go back to the list, then that plan has moved from "Awaiting decision" to "Decided".

### S-16: Review a submitted plan with all its figures

**Serves:** J-9 · **Status:** Implemented

**Uses:** A.1, A.2

As a Finance/HR Approver, I want to open a submitted plan and see its courses and every figure the manager saw, so that I can judge it without rebuilding the numbers myself.

**Acceptance criteria**

1. Given Plan E with a budget of 30,000 has been submitted, when I open it, then I see each course with its cost per learner, learners and course cost, and also the total cost, cost per employee, budget used, remaining and employees covered, all with the same values the manager saw.
2. Given the plan is over budget, then I see the same warning as the manager: "Over budget by SAR 8,000.00 (26.7%)".
3. Given I open any plan as the Approver, then no field can be edited, and no save, submit or delete control is shown.
4. Given the plan has 50 courses, when I open it at 360 px wide, then every course can be read with no horizontal scrolling.

### S-17: Approve a plan

**Serves:** J-10 · **Status:** Implemented

**Uses:** A.4

As a Finance/HR Approver, I want to approve a submitted plan, so that the manager knows the spending is committed.

**Acceptance criteria**

1. Given a Submitted plan, when I choose Approve, then I am asked "Approve this plan? This cannot be undone." Confirming sets the status to Approved, shows "Plan approved", and adds an "Approved" history entry with my name and the time. Cancelling changes nothing.
2. Given an Approved plan, when I open it, then no Approve or Return control is shown.
3. Given I opened a plan while it was Submitted, and it has since stopped being Submitted (for example, the demo data was reset in another tab), when I confirm Approve, then I see "This plan is no longer waiting for a decision." and nothing changes.
4. Given an Approved plan, when the manager opens it, then it is read-only and shows status Approved.

### S-18: Return a plan with a reason

**Serves:** J-10 · **Status:** Implemented

**Uses:** A.3, A.4

As a Finance/HR Approver, I want to return a submitted plan to its manager with a reason, so that they know exactly what to change.

**Acceptance criteria**

1. Given a Submitted plan, when I choose Return, then I see a reason field with a live counter, for example "0 / 500".
2. Given a reason of 10 characters after trimming spaces, when I confirm, then the plan becomes Returned, I see "Plan returned to the manager", and a "Returned" history entry is added with my name, the time and the reason.
3. Given a reason of 9 characters, or of only spaces, when I confirm, then I see "Reason must be 10 to 500 characters." and the plan stays Submitted.
4. Given a reason of exactly 500 characters, then it is accepted. Given I type or paste more than 500 characters, then I see "Reason must be 10 to 500 characters." and cannot confirm until the reason is 500 or fewer.
5. Given I start a return and then cancel, then the plan stays Submitted and the reason is discarded.
6. Given the plan stopped being Submitted after I opened it, when I confirm the return, then I see "This plan is no longer waiting for a decision." and nothing changes.
7. Given I have typed a return reason and not confirmed it, when I try to leave the plan, then I am asked "Leave without saving? Your changes will be lost." as in S-6 #7. Choosing to stay keeps the reason.

### S-19: See a plan's full history

**Serves:** J-11 · **Status:** Implemented

**Uses:** A.4, A.6

As a Finance/HR Approver, I want to see every round of a plan's history, so that I can check whether my earlier concerns were addressed.

**Acceptance criteria**

1. Given a plan that was submitted, returned, resubmitted and approved, when I open its history, then I see five entries, oldest first: Created, Submitted, Returned (with its reason), Resubmitted and Approved, each with the actor's name and the date and time.
2. Given a plan returned twice, then each return shows its own reason.
3. Given a plan that was never returned, then its history has no return entries and shows no empty reason.

### S-20: Sign in as the Approver with access to decisions only

**Serves:** J-12 · **Status:** Implemented

**Uses:** A.4, A.5

As a Finance/HR Approver, I want to sign in to my own account, reach only the screens and actions meant for my role, and sign out when I am done, so that every decision on record was made by the right person.

**Acceptance criteria**

1. Given the demo Approver credentials, when I sign in, then I land on "Awaiting decision", and my name and role are shown in the header.
2. Given a wrong email or password, when I sign in, then I see "Email or password is incorrect." and I am not signed in.
3. Given I am signed in as the Approver, when I open the address of the plan editor or the manager's plan list directly, then I see "You don't have access to this page." and no create, edit, save, submit or delete control.
4. Given the address of a Draft plan, when I open it as the Approver, then I see "Plan not found".
5. Given I am signed in as the L&D Manager, then no Approve or Return control is shown anywhere, and opening an Approver address shows "You don't have access to this page."
6. Given I sign out, then I land on the sign-in screen, and the Back button and direct addresses show no plan data.
7. Given each history entry for an approval or return, then it records the Approver account that made the decision.

### S-21: Review plans in Arabic or English

**Serves:** J-13 · **Status:** Implemented

**Uses:** A.2, A.6

As a Finance/HR Approver, I want to switch the interface between English and Arabic, with amounts and dates formatted for that language in Western digits, so that I can read figures and reasons without misunderstanding them.

**Acceptance criteria**

1. Given the interface is in English, when I switch to Arabic, then the lists, plan view, history, return dialog and messages are all shown in Arabic, right to left.
2. Given a return reason I type in Arabic, when the manager views it in the English interface, then it is shown exactly as I wrote it, right to left.
3. Given Plan E with a budget of 30,000 in Arabic, then the overspend amount and percentage use Western digits and Arabic formatting, as in S-14.
4. Given I switch language while typing a return reason, then the text I typed is kept.

---

## General requirements

These apply across the app, not to one job. Every story marked Implemented must also meet GR-1 to GR-6.

### GR-1: "How to use" guide for each role

**Status:** Implemented

**Acceptance criteria**

1. Given I am signed in as the L&D Manager, when I open "How to use" from the header, then I see a guide of 3 to 5 steps written for the L&D Manager: build a plan, read the figures, save, submit, and handle a return.
2. Given I am signed in as the Approver, when I open "How to use", then I see a guide of 3 to 5 steps written for the Approver: find waiting plans, review the figures, and approve or return with a reason.
3. Given the interface is in Arabic, then the guide is in Arabic and right to left. Given it is in English, then the guide is in English.
4. Given the guide is open, when I press Esc or the close control, then it closes and keyboard focus returns to the "How to use" control.
5. Given I have unsaved changes in a plan, when I open and then close the guide, then my changes are still there.

### GR-2: Responsive layout

**Status:** Implemented

**Uses:** A.3

**Acceptance criteria**

1. Given a viewport 360 px wide, 768 px wide or 1280 px wide or wider, when I use any screen in either language, then nothing scrolls horizontally and no text or control is cut off.
2. Given a viewport narrower than 768 px, then the course rows are stacked as cards, and the results stay visible or are one tap away.
3. Given a touch device, then every interactive control is at least 44 × 44 px.
4. Given a 100-character plan or course name, or the largest amounts from S-1 criterion 7, then at 360 px they wrap or are shortened with the full value available, with no horizontal scrolling.

### GR-3: Visual design inspired by KnowledgeCity

**Status:** Implemented

**Acceptance criteria**

1. Given the source code, then every colour, font, font size, spacing and corner radius comes from one design-tokens file, and no component uses a hard-coded colour.
2. Given the design-tokens file, then it notes that the palette and typography are inspired by KnowledgeCity's public website, and names the fonts used for English and for Arabic.
3. Given the repository, then it holds no KnowledgeCity logo, image, icon or other copied asset, and the app shows no KnowledgeCity branding.
4. Given any text and its background colour from the tokens, then the contrast is at least 4.5:1 for normal text and 3:1 for large text and interface parts.

### GR-4: Accessibility (WCAG 2.1 AA)

**Status:** Implemented

**Acceptance criteria**

1. Given each screen and dialog, in English and in Arabic, when axe is run on it, then it reports zero serious and zero critical violations.
2. Given only a keyboard, then I can sign in, build, save, submit, delete, approve, return, switch language, open the guide and sign out. Focus is always visible and follows a logical order in both reading directions.
3. Given a dialog opens, then focus moves into it, stays inside it until it closes, and returns to the control that opened it.
4. Given a field error, then it is announced by screen readers and linked to its field. Given a submit that fails, then focus moves to the first field with an error.
5. Given every field, then it has a visible label, and status and over-budget markers are never shown by colour alone.
6. Given the browser zoom is at 200%, then all content and functions are still available with no horizontal scrolling at 1280 px.

### GR-5: Performance

**Status:** Implemented

**Acceptance criteria**

1. Given a plan with 50 courses, when I change any value, then every figure is updated within 100 ms, as measured by an automated test in the browser.

The Lighthouse audit that was criterion 2 here is now GR-7, a planned item: it was not run in this version.

### GR-6: Security

**Status:** Implemented

**Uses:** A.3, A.5

**Acceptance criteria**

1. Given the repository and its full history, when a secret scan is run, then it finds no API keys, tokens or real passwords. The only credentials in the repository are the public demo values in A.5, labelled as such.
2. Given the installed dependencies, when `npm audit --audit-level=high` is run, then it reports no high or critical findings.
3. Given the production build, then every page is served with a Content Security Policy that allows scripts only from the app's own origin and does not allow `unsafe-inline` or `unsafe-eval` for scripts.
4. Given a plan name, course name or return reason containing `<img src=x onerror=alert(1)>`, when it is shown on any screen, then it appears as plain text and no script runs.
5. Given stored data that has been edited by hand in the browser so that it is malformed, when the app loads it, then the app does not crash or run injected code. It shows "Some saved data could not be read." and keeps working with the data it can read.

### GR-7: Lighthouse audit (planned)

**Status:** Not implemented. Lighthouse audit of 90 or more, planned; not run in this version.

This was GR-5 criterion 2. It is not one of GR-1 to GR-6, so it does not decide whether a story is Implemented.

**Acceptance criteria**

1. Given the production build, when Lighthouse is run on the sign-in screen, the plan editor and the Approver's list, then the performance score and the accessibility score are each 90 or higher.

---

## Demo requirements

These help reviewers try the app. They serve no job.

### DR-1: Sample plans on first sign-in

**Status:** Implemented

**Uses:** A.4, A.5, A.6

**Acceptance criteria**

1. Given the browser holds no data for the app, when either role signs in for the first time, then sample plans are loaded for two managers: the demo L&D Manager and a second manager who has no sign-in.
2. Given the sample plans, then the demo L&D Manager has at least one plan in each status: Draft, Submitted, Approved and Returned. The second manager has at least one Draft and at least one Submitted plan.
3. Given the sample plans, then at least one Submitted plan is over budget, at least one is within budget, at least one uses a currency other than SAR, and at least one has a history with more than one round (returned and then resubmitted).
4. Given the sample data has already been loaded and changed, when anyone signs in again, then the sample data is not loaded a second time and the changes are kept.
5. Given the sample plans, then every timestamp in them is set relative to the moment the data was first loaded (for example, submitted 3 days earlier) and stored as a UTC ISO 8601 string (A.6 #6).
6. Given the sample plans, then at least one plan has an Arabic plan name and Arabic course names, and they are shown in their own reading direction (A.6 #5).

### DR-2: Reset demo data

**Status:** Not implemented. It was a stretch item, cut in slice 7 to keep time for the final checks. The data layer can already replace every plan with the samples (a unit test cites DR-2 #2 and #3), but there is no "Reset demo data" control, so none of the criteria can be met in the app. To start again, clear the site's storage in the browser; the sample plans load at the next sign-in.

**Uses:** A.5

**Acceptance criteria**

1. Given I am signed in as either role, when I choose "Reset demo data", then I am asked "Reset all plans to the original sample data? Plans you created or changed will be lost." Cancelling changes nothing.
2. Given I confirm, then every plan is replaced by the original sample plans from DR-1, I see "Demo data reset", I stay signed in, and I land on my role's start screen.
3. Given I reset, then my language choice is kept.
4. Given I had unsaved changes in a plan, when I choose reset, then the confirmation also warns that unsaved changes will be lost.

### DR-3: Show the demo credentials

**Status:** Implemented

**Uses:** A.5

**Acceptance criteria**

1. Given I open the sign-in screen, then I see the email and password of both demo accounts (L&D Manager and Finance/HR Approver), labelled "Public demo credentials, not secret", in the interface language.
2. Given I open the README, then it lists the same two accounts with the same label.
3. Given I select a demo account on the sign-in screen, then its email and password are filled in, and I can sign in without typing them.
4. Given the credentials in the README, on the sign-in screen and in the code, then all three match.

---

## Planned stories

These are stories we would build next. They are not part of this version.

### S-22: Sign in with real accounts

**Serves:** J-12 · **Status:** Not implemented. Planned for a later version.

**Uses:** A.5

As a Finance/HR Approver, I want each person to sign in with their own organization account instead of a shared demo account, so that every decision on record is tied to a real, verified person.

**Acceptance criteria**

1. Given a user with an organization account and the Approver role, when they sign in through the organization's identity provider, then they land on "Awaiting decision" and their own name is recorded on each decision.
2. Given a user without an assigned role, when they sign in, then they see "Your account has no access to the Training Budget Calculator." and no plan data.
3. Given a signed-in session that has been idle longer than the organization's time limit, when the user acts, then they are asked to sign in again and nothing is changed.

### S-23: Share plans through a backend

**Serves:** J-3 · **Status:** Not implemented. Planned for a later version.

**Uses:** A.4

As an L&D Manager, I want my submitted plans to reach the Approver on their own device, so that I can get a decision without both of us using the same browser.

**Acceptance criteria**

1. Given I submit a plan on my device, when the Approver signs in on another device, then the plan is listed under "Awaiting decision".
2. Given the network is unavailable when I save or submit, then I see "Could not reach the server. Your entries are still here; try again." and nothing is lost on screen.
3. Given two people act on the same plan at the same time, then only the first change is saved, and the second person sees that the plan has changed and is shown its current state.
4. Given the backend replaces browser storage, then no domain or workflow rule from S-1 to S-21 needs to change, only the data layer behind the repository interface.

### S-24: Include VAT and discounts in the cost

**Serves:** J-1 · **Status:** Not implemented. Planned for a later version.

**Uses:** A.1, A.2, A.3

As an L&D Manager, I want to apply a VAT rate and a discount to a plan, so that the total I propose is the amount the organization will actually pay.

**Acceptance criteria**

1. Given Plan E with a 10% discount and 15% VAT, when the figures update, then I see the subtotal SAR 38,000.00, the discount SAR 3,800.00, VAT SAR 5,130.00 and a total of SAR 39,330.00, and the budget figures use that total.
2. Given a VAT rate or discount below 0% or above 100%, then I see "Enter a percentage from 0 to 100."
3. Given VAT and discount are both 0%, then every figure matches the result without them.

### S-25: Withdraw a submitted plan

**Serves:** J-3 · **Status:** Not implemented. Planned for a later version.

**Uses:** A.4

As an L&D Manager, I want to withdraw a plan I submitted before the Approver decides on it, so that I can correct a mistake without waiting for it to be returned.

**Acceptance criteria**

1. Given a Submitted plan, when I withdraw it and confirm, then it becomes a Draft again, it leaves the Approver's "Awaiting decision" list, and its history gains a "Withdrawn" entry with my name and the time.
2. Given an Approved or Returned plan, then no withdraw control is shown.
3. Given the Approver decided on the plan after I opened it, when I confirm withdraw, then I see "This plan has already been decided." and nothing changes.

---

## Traceability

| Role | Job | Stories |
|---|---|---|
| L&D Manager | J-1 Know the true cost of training | S-1, S-2, S-24 (planned) |
| L&D Manager | J-2 Fit the training to the budget | S-3, S-4, S-5 |
| L&D Manager | J-3 Get a spending decision | S-6, S-7, S-23 (planned), S-25 (planned) |
| L&D Manager | J-4 Respond to a rejection | S-10, S-11 |
| L&D Manager | J-5 Keep track of my requests | S-8, S-9 |
| L&D Manager | J-6 Keep team budgets confidential | S-12 |
| L&D Manager | J-7 Work in my own language | S-13, S-14 |
| Finance/HR Approver | J-8 See what needs my decision | S-15 |
| Finance/HR Approver | J-9 Judge a request quickly | S-16 |
| Finance/HR Approver | J-10 Decide and explain | S-17, S-18 |
| Finance/HR Approver | J-11 Check earlier rounds | S-19 |
| Finance/HR Approver | J-12 Trust who decided | S-20, S-22 (planned) |
| Finance/HR Approver | J-13 Work in my own language | S-21 |
| (no job) | General requirements | GR-1 to GR-6, GR-7 (planned) |
| (no job) | Demo requirements | DR-1 to DR-3 |

---

## Appendix A: Shared definitions

This appendix is the only place these rules are defined. Stories refer to its items by number in their **Uses** line.

### A.1 Calculations and money

For a plan with team size *T*, budget *B* and courses *i*, each with cost per learner *pᵢ* and learners *nᵢ*:

| Figure | Formula | Shown as |
|---|---|---|
| Course cost | *pᵢ × nᵢ* | Amount |
| Total cost | *Σ (pᵢ × nᵢ)* | Amount |
| Cost per employee | Total cost ÷ *T* | Amount |
| Budget used | Total cost, and Total cost ÷ *B* × 100 | Amount and % |
| Budget remaining | *B* − Total cost, or 0 when that is negative | Amount |
| Employees covered | ⌊ *B* × *T* ÷ Total cost ⌋, capped at *T* | Whole number |
| Overspend (over budget only) | Total cost − *B*, and (Total cost − *B*) ÷ *B* × 100 | Amount and % |

1. **Over budget** means Total cost > *B*. Total cost = *B* is within budget.
2. **Money is never a floating-point number.** Amounts are held as whole numbers of the currency's minor unit (for example halalas or fils), or with a decimal library. Intermediate results can exceed 2⁵³ (for example *B* × *T* in fils at the largest inputs is 10¹⁷), so they use `BigInt` or the decimal library, never `Number`.
3. **Minor units:** KWD has 3 decimal places. SAR, AED, QAR, EGP and USD have 2.
4. **Rounding:** calculations are exact. Results are rounded only for display, half up, to the currency's minor unit. Percentages are shown to 1 decimal place, rounded half up.
5. **Small percentages:** a percentage above 0 but under 0.05 is shown as "<0.1%".
6. **Over budget by a hair:** when a plan is over budget but Budget used would round to 100.0%, it is shown as ">100.0%", so it never looks like exactly 100% of the budget.
7. **Employees covered** is calculated from exact values, never from the rounded cost per employee.
8. Amounts are never shown in scientific notation.
9. With any calculation input missing or invalid, every figure that depends on it shows "—" (see A.3).

### A.2 Worked example: Plan E

Several acceptance criteria use this plan.

Currency SAR, team size 25.

- Course A "Leadership Essentials": 1,200.00 × 25 learners = 30,000.00.
- Course B "Excel for Analysts": 800.00 × 10 learners = 8,000.00.
- Total cost 38,000.00. Cost per employee 38,000.00 ÷ 25 = 1,520.00.

| Budget | Budget used | Remaining | Covered | Overspend |
|---|---|---|---|---|
| 40,000.00 | 38,000.00 (95.0%) | 2,000.00 | 25 (⌊26.3⌋ = 26, capped at team size) | none |
| 38,000.00 | 38,000.00 (100.0%) | 0.00 | 25 | none |
| 37,999.99 | 38,000.00 (>100.0%) | 0.00 | 24 | 0.01 (<0.1%) |
| 30,000.00 | 38,000.00 (126.7%) | 0.00 | 19 (⌊19.7⌋) | 8,000.00 (26.7%) |

### A.3 Input rules

| Field | Rule | Message when broken (English) |
|---|---|---|
| Plan name | Required, 1–100 characters after trimming spaces | "Plan name is required." / "Plan name must be 100 characters or fewer." |
| Period | A start date and an end date, each required and a real calendar date, chosen with the browser's date picker. The end date is on or after the start date. Stored as ISO 8601 calendar dates ("2027-01-01"), with no time of day or time zone. Shown as a range for the interface language, e.g. "1 Jan 2027 – 31 Mar 2027" | "Start date is required." / "End date is required." / "Enter a valid date." / "End date must be on or after the start date." |
| Currency | One of SAR, AED, QAR, KWD, EGP, USD. Default SAR | (chosen from a list, cannot be invalid) |
| Team size | Whole number from 1 to 100,000 | "Team size must be a whole number from 1 to 100,000." |
| Budget | Greater than 0, at most 1,000,000,000, at most the currency's decimal places (A.1) | "Budget must be greater than 0 and at most 1,000,000,000." / "Use at most 2 decimal places for SAR." |
| Courses | 1 to 50 courses per plan | "Add at least one course." / "A plan can have at most 50 courses." |
| Course name | Required, 1–100 characters after trimming spaces | "Course name is required." / "Course name must be 100 characters or fewer." |
| Cost per learner | Greater than 0, at most 1,000,000, at most the currency's decimal places (A.1) | "Cost per learner must be greater than 0 and at most 1,000,000." / "Use at most 3 decimal places for KWD." |
| Learners | Whole number from 1 to the team size | "Learners must be a whole number from 1 to 25 (the team size)." / with no valid team size (A.3 #8): "Learners must be a whole number from 1 to 100,000." |
| Return reason | 10–500 characters after trimming spaces | "Reason must be 10 to 500 characters." |

1. Number fields accept Western digits (0–9), Arabic-Indic digits (٠–٩) and Extended Arabic-Indic digits (۰–۹, as typed on Persian and Urdu keyboards), and convert both Arabic-Indic forms to Western digits. They accept optional thousands separators and one decimal point. Leading and trailing spaces are ignored. Anything else, such as letters, a minus sign or "1e5", is invalid. In detail:
   - **Separators:** the thousands separator is "," or the Arabic "٬" (U+066C). The decimal point is "." or the Arabic "٫" (U+066B).
   - **Grouping:** thousands separators must split the whole part into groups of 3. "1,200" and "1,200,000" are valid; "12,00", "1,2,3" and "0,500" are invalid.
   - **Whole-number fields** (team size, learners) take no decimal point: "25.0" is invalid.
   - **Amount fields** (budget, cost per learner) need a digit on both sides of a decimal point: ".5" and "5." are invalid.
2. Each message is shown next to its field and linked to it for screen readers. Every message has an Arabic version (A.6). **When a message appears:** the figures update on every keystroke, but a field's message first appears when the user leaves a field they have changed, and from then on it updates as they type. Tabbing through an untouched field shows no message. A message caused by another field (learners above a lowered team size, or too many decimal places after a currency change) also appears at once on any field that already holds a value. Saving or submitting shows every message (A.3 #4, #5).
3. While any field used in a calculation is invalid, the figures that depend on it show "—" and the results area shows "Fix the highlighted fields to see the results." As soon as the field is valid again, the figures reappear without reloading the page.
4. **Saving a draft** needs only a valid plan name. Empty fields are allowed, but any field holding an invalid value blocks saving.
5. **Submitting or resubmitting** needs every field valid, at least one course and a budget.
6. All user-entered text is stored and shown exactly as typed, and always rendered as text, never as markup.
7. **Text length** limits count Unicode code points after trimming spaces, so each Arabic letter or emoji counts as one character.
8. **Which figures show "—"** (A.1 #9): an empty or invalid team size hides every figure, because learner limits depend on it. Until the team size is valid, learners are checked against the largest team size, 100,000. Their message then names that limit without "(the team size)". An empty or invalid cost per learner or learners in any course hides that course's cost and every plan figure. An empty or invalid budget hides only budget used, remaining, employees covered and overspend; total cost and cost per employee are still shown. Plan name, period and course names never hide a figure.

### A.4 Plan statuses and history

| From | Action | Who | To |
|---|---|---|---|
| (new) | Save | L&D Manager | Draft |
| Draft | Submit | L&D Manager | Submitted |
| Draft | Delete | L&D Manager | (removed) |
| Submitted | Approve | Finance/HR Approver | Approved (final) |
| Submitted | Return with reason | Finance/HR Approver | Returned |
| Returned | Save | L&D Manager | Returned (changes kept) |
| Returned | Resubmit | L&D Manager | Submitted |

1. Any other change of status is refused, including acting on a plan whose status changed after it was opened. A manager's save or submit is also refused when the plan was changed in any way after it was opened; the manager then sees the message in S-6 #9 and keeps their entries on screen.
2. A plan can be edited only while it is Draft or Returned, and only by the manager who owns it.
3. Every status change adds a history entry: the action (Created, Submitted, Returned, Resubmitted or Approved), the actor's name, the date and time as a UTC timestamp (A.6), and for a return, the reason. Saving a draft does not add an entry.
4. History entries are never changed or removed while the plan exists.
5. Approving, deleting a draft, and submitting an over-budget plan each ask for confirmation first.

### A.5 Accounts and access

1. There are two static demo accounts: one L&D Manager, **Layla Hassan** (`layla.manager@demo.example`), and one Finance/HR Approver, **Omar Saeed** (`omar.approver@demo.example`). A second manager, **Karim Nabil**, owns sample plans but has no account. `.example` is a reserved domain, so no real mailbox is named. Their passwords are `Demo-Manager-2026` (Layla) and `Demo-Approver-2026` (Omar).
2. Their credentials are public demo values. They are shown on the sign-in screen and in the README, labelled "Public demo credentials, not secret".
3. **Who sees what:** an L&D Manager sees only their own plans, in every status. The Approver sees every plan that is not a Draft, from every manager.
4. **Not signed in:** any address shows the sign-in screen and no plan data.
5. **The other role's screen:** a signed-in user who opens it by address sees "You don't have access to this page." and a link to their own start screen.
6. **A plan the user may not see**, or one that does not exist, shows "Plan not found", so the app never reveals that a hidden plan exists.
7. A signed-in user stays signed in when the page is reloaded, until they sign out. After sign-out, the Back button shows no plan data.
8. Start screens: the L&D Manager's plan list, and the Approver's "Awaiting decision" list.
9. **Signing in:** the email is matched after trimming leading and trailing spaces, ignoring upper and lower case. The password must match exactly, including case. The sign-in is remembered in the browser (`localStorage`, key `tbc.session`, holding only the person's id) until sign-out; a demo-data reset (DR-2) keeps it. This is a demo of role-based access, not real security (see S-22).

### A.6 Language and formatting

1. The interface is available in English and in Arabic. In Arabic the page direction is right-to-left and the page language is set to Arabic.
2. On the first visit the language follows the browser's preferred language: Arabic if it is Arabic, otherwise English. After that, the user's choice is remembered across reloads and sign-ins.
3. Both languages use Western digits (0–9) only. Arabic-Indic digits never appear in figures, dates or counters.
4. Amounts, percentages, thousands separators and currency names or symbols use the browser's standard formatting for the interface language with Latin digits, with the decimal places from A.1.
5. Numbers and amounts always read left to right, also inside Arabic text. User-entered text is shown in its own reading direction.
6. **Timestamps:** every timestamp is stored as an ISO 8601 UTC string, for example "2026-12-13T01:09:00.000Z". This includes history entries, submission and decision dates, last-updated dates and the sample data. Timestamps are displayed in the browser's local time zone, using `Intl.DateTimeFormat` for the interface language with Latin digits. Sorting by date always uses the stored UTC value, never the displayed text. A plan's period dates (A.3) are calendar dates, not timestamps: they are stored and shown without a time zone, so the same dates appear in every time zone.
7. Switching language never loses anything the user has typed.

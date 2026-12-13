// Slice 6: the Approver workflow (S-15 to S-19, S-18 #7, S-20 #7, S-21 #4), in English and Arabic, at every viewport.
import { expect, test, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';
import { expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';
import { amountIn, fill, percentIn } from './helpers/intl';

const MESSAGES = { en, ar } as const;
const LOCALES = { en: 'en-US', ar: 'ar-EG' } as const;
const DATE_LOCALES = { en: 'en-GB', ar: 'ar-u-nu-latn' } as const;
const OMAR = { id: 'approver-omar', name: 'Omar Saeed', email: 'omar.approver@demo.example', password: 'Demo-Approver-2026' };
const LAYLA = { name: 'Layla Hassan', email: 'layla.manager@demo.example', password: 'Demo-Manager-2026' };
const KARIM = 'Karim Nabil';

// Sample plans (DR-1).
const SALES = { id: 'sample-layla-submitted', name: 'Sales onboarding' }; // Plan E, budget 30,000: over budget
const DIGITAL = { id: 'sample-layla-resubmitted', name: 'Digital skills for HR' }; // returned once, resubmitted
const KARIM_PLAN = { id: 'sample-karim-submitted', name: 'برنامج تطوير المشرفين' };
const APPROVED = { id: 'sample-layla-approved', name: 'Finance team upskilling' };
const RETURNED = { id: 'sample-layla-returned', name: 'Leadership programme' };
const DRAFTS = ['Customer service refresh', 'Warehouse safety refresher'];

for (const language of ['en', 'ar'] as const) {
  const t = MESSAGES[language];

  test.describe(`approver workflow, ${language}`, () => {
    test.use({ locale: LOCALES[language] });

    // ---------- Helpers ----------

    const heading = (page: Page) => page.getByRole('heading', { level: 1 });
    const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
    const rows = (page: Page) => page.getByTestId('approval-row');
    const rowFor = (page: Page, name: string) => rows(page).filter({ hasText: name });
    const statusMessage = (page: Page) => page.getByTestId('plan-status-message');
    const errorMessage = (page: Page) => page.getByTestId('plan-error-message');
    const history = (page: Page) => page.getByTestId('history-entry');
    const reasonField = (page: Page) => page.getByLabel(t.returnReasonLabel, { exact: true });
    const counter = (page: Page) => page.getByTestId('reason-counter');
    const historyText = (action: string, name: string) => fill(t.historyBy, { action, name });
    const reasonError = fill(t.errorReason, { min: '10', max: '500' });
    const amount = (page: Page, english: string) => amountIn(page, language, english);

    /** Sets the interface language once per tab, then signs in through the sign-in screen, so the sample plans load. */
    async function signIn(page: Page, who: { email: string; password: string } = OMAR) {
      await page.addInitScript((lang) => {
        if (!sessionStorage.getItem('tbc.test.language')) {
          localStorage.setItem('tbc.language', lang);
          sessionStorage.setItem('tbc.test.language', lang);
        }
      }, language);
      await page.goto('/#/sign-in');
      await signInHere(page, who);
    }

    async function signInHere(page: Page, who: { email: string; password: string }) {
      await page.getByLabel(t.emailLabel, { exact: true }).fill(who.email);
      await page.getByLabel(t.passwordLabel, { exact: true }).fill(who.password);
      await button(page, t.signInButton).click();
      await expect(heading(page)).toHaveText(who === OMAR ? t.awaitingDecisionHeading : t.myPlansHeading);
    }

    async function openPlan(page: Page, plan: { id: string; name: string }) {
      await page.goto(`/#/plans/${plan.id}`);
      await expect(heading(page)).toHaveText(plan.name);
    }

    async function checkScreen(page: Page) {
      await expectNoSeriousAxeViolations(page);
      await expectNoHorizontalScroll(page);
    }

    async function stored(page: Page, id: string) {
      return page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? 'null') as {
            status: string;
            submittedAt: string;
            input: Record<string, unknown>;
            history: Record<string, unknown>[];
          },
        `tbc.plan.${id}`,
      );
    }

    /** Edits a stored plan in place, as another tab or a demo-data reset would. */
    async function editStored(page: Page, id: string, patch: Record<string, unknown>, addHistory: object[] = []) {
      await page.evaluate(
        ([key, changes, entries]) => {
          const plan = JSON.parse(localStorage.getItem(key) ?? 'null') as { history: object[] };
          localStorage.setItem(key, JSON.stringify({ ...plan, ...changes, history: [...plan.history, ...entries] }));
        },
        [`tbc.plan.${id}`, patch, addHistory] as const,
      );
    }

    /** The stored timestamp shown as a date in the interface language (A.6 #6). */
    async function shownDate(page: Page, iso: string) {
      return page.evaluate(
        ([value, locale]) => new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(value)),
        [iso, DATE_LOCALES[language]] as const,
      );
    }

    async function approve(page: Page) {
      await button(page, t.approve).click();
      await expect(page.getByRole('dialog', { name: t.approveConfirm })).toBeVisible();
      await page.getByRole('dialog').getByRole('button', { name: t.approve, exact: true }).click();
      await expect(statusMessage(page)).toHaveText(t.planApproved);
    }

    async function startReturn(page: Page, reason: string) {
      await button(page, t.returnPlan).click();
      await reasonField(page).fill(reason);
    }

    async function expectNoDecisionControls(page: Page) {
      await expect(button(page, t.approve)).toHaveCount(0);
      await expect(button(page, t.returnPlan)).toHaveCount(0);
      await expect(page.getByTestId('decision-panel')).toHaveCount(0);
    }

    // ---------- S-15: the lists ----------

    test('S-15 #1, #4: the Approver lands on Awaiting decision; every Submitted plan, oldest submission first, with each column', async ({
      page,
    }) => {
      await signIn(page);
      await expect(page).toHaveURL(/#\/approvals$/);
      await expect(rows(page).getByRole('link')).toHaveText([DIGITAL.name, KARIM_PLAN.name, SALES.name]);

      const expected = [
        { plan: DIGITAL, manager: LAYLA.name, total: 'SAR 35,500.00', budget: 'SAR 40,000.00' },
        { plan: KARIM_PLAN, manager: KARIM, total: 'EGP 130,000.00', budget: 'EGP 150,000.00' },
        { plan: SALES, manager: LAYLA.name, total: 'SAR 38,000.00', budget: 'SAR 30,000.00' },
      ];
      for (const row of expected) {
        const r = rowFor(page, row.plan.name);
        await expect(r.getByTestId('approval-row-manager')).toHaveText(row.manager);
        await expect(r.getByTestId('approval-row-period')).toContainText('2027');
        await expect(r.getByTestId('approval-row-total')).toHaveText(await amount(page, row.total));
        await expect(r.getByTestId('approval-row-budget')).toHaveText(await amount(page, row.budget));
        const { submittedAt } = await stored(page, row.plan.id);
        await expect(r.getByTestId('approval-row-date')).toHaveText(await shownDate(page, submittedAt));
      }
      // S-15 #4: no Draft in either list.
      for (const draft of DRAFTS) await expect(page.getByText(draft)).toHaveCount(0);
      await checkScreen(page);
    });

    test('S-15 #2: an over-budget plan shows a marker with the overspend percentage; plans within budget do not', async ({
      page,
    }) => {
      await signIn(page);
      const marker = rowFor(page, SALES.name).getByTestId('approval-row-over-budget');
      await expect(marker).toHaveText(fill(t.overBudgetByPercent, { percent: await percentIn(page, language, '26.7%') }));
      await expect(rowFor(page, DIGITAL.name).getByTestId('approval-row-over-budget')).toHaveCount(0);
      await expect(rowFor(page, KARIM_PLAN.name).getByTestId('approval-row-over-budget')).toHaveCount(0);
    });

    test('S-15 #3, #4: Decided lists every Approved and Returned plan, the most recent decision first, with no Drafts', async ({
      page,
    }) => {
      await signIn(page);
      await page.getByRole('navigation', { name: t.approvalListsLabel }).getByRole('link', { name: t.decidedHeading }).click();
      await expect(heading(page)).toHaveText(t.decidedHeading);
      await expect(page).toHaveURL(/#\/approvals\/decided$/);
      await expect(rows(page).getByRole('link')).toHaveText([RETURNED.name, APPROVED.name]);
      await expect(rowFor(page, RETURNED.name).getByTestId('plan-status')).toHaveText(t.statusReturned);
      await expect(rowFor(page, APPROVED.name).getByTestId('plan-status')).toHaveText(t.statusApproved);
      for (const draft of DRAFTS) await expect(page.getByText(draft)).toHaveCount(0);
      await checkScreen(page);
    });

    test('S-15 #5: with nothing submitted, Awaiting decision says "No plans are waiting for your decision."', async ({ page }) => {
      await signIn(page);
      for (const plan of [SALES, DIGITAL, KARIM_PLAN]) {
        const { submittedAt } = await stored(page, plan.id);
        await editStored(page, plan.id, { status: 'approved', decidedAt: submittedAt });
      }
      await page.reload();
      await expect(heading(page)).toHaveText(t.awaitingDecisionHeading);
      await expect(page.getByTestId('approvals-empty')).toHaveText(t.noPlansAwaiting);
      await expect(rows(page)).toHaveCount(0);
      await checkScreen(page);
    });

    test('S-15 #6: an approved plan moves from Awaiting decision to Decided', async ({ page }) => {
      await signIn(page);
      await rowFor(page, SALES.name).getByRole('link').click();
      await expect(heading(page)).toHaveText(SALES.name);
      await approve(page);
      // The plan is decided now, so its back link goes to Decided.
      await page.getByRole('link', { name: t.backToDecided }).click();
      await expect(heading(page)).toHaveText(t.decidedHeading);
      await expect(rows(page).first().getByRole('link')).toHaveText(SALES.name);
      await page.getByRole('link', { name: t.awaitingDecisionHeading, exact: true }).click();
      await expect(rows(page).getByRole('link')).toHaveText([DIGITAL.name, KARIM_PLAN.name]);
    });

    // ---------- S-16: review ----------

    test('S-16 #1, #2, S-21 #3: a submitted Plan E shows every course and figure the manager saw, with the same warning in the interface language', async ({
      page,
    }) => {
      await signIn(page);
      await openPlan(page, SALES);
      const courses = page.getByTestId('view-course');
      await expect(courses).toHaveCount(2);
      await expect(courses.nth(0)).toContainText('Leadership Essentials');
      await expect(courses.nth(0)).toContainText(await amount(page, 'SAR 1,200.00'));
      await expect(courses.nth(0)).toContainText('25');
      await expect(courses.nth(0).getByTestId('view-course-cost')).toHaveText(await amount(page, 'SAR 30,000.00'));
      await expect(courses.nth(1)).toContainText('Excel for Analysts');
      await expect(courses.nth(1)).toContainText(await amount(page, 'SAR 800.00'));
      await expect(courses.nth(1).getByTestId('view-course-cost')).toHaveText(await amount(page, 'SAR 8,000.00'));

      await expect(page.getByTestId('total-cost')).toHaveText(await amount(page, 'SAR 38,000.00'));
      await expect(page.getByTestId('cost-per-employee')).toHaveText(await amount(page, 'SAR 1,520.00'));
      await expect(page.getByTestId('budget-used')).toHaveText(
        fill(t.amountWithPercent, { amount: await amount(page, 'SAR 38,000.00'), percent: await percentIn(page, language, '126.7%') }),
      );
      await expect(page.getByTestId('remaining')).toHaveText(await amount(page, 'SAR 0.00'));
      await expect(page.getByTestId('employees-covered')).toHaveText(fill(t.employeesCovered, { covered: '19', team: '25' }));
      await expect(page.getByTestId('over-budget-warning')).toHaveText(
        fill(t.overBudget, { amount: await amount(page, 'SAR 8,000.00'), percent: await percentIn(page, language, '26.7%') }),
      );
      await checkScreen(page);
    });

    test('S-16 #3: no field can be edited, and there is no save, submit or delete control', async ({ page }) => {
      await signIn(page);
      for (const plan of [SALES, APPROVED, RETURNED]) {
        await openPlan(page, plan);
        await expect(page.getByRole('textbox')).toHaveCount(0);
        await expect(page.getByRole('combobox')).toHaveCount(0);
        for (const name of [t.saveDraft, t.saveChanges, t.submitForApproval, t.resubmitForApproval]) {
          await expect(button(page, name)).toHaveCount(0);
        }
        await expect(page.getByRole('button', { name: /delete|حذف/i })).toHaveCount(0);
      }
    });

    test('S-16 #4: a plan with 50 courses can be read in full with no horizontal scrolling', async ({ page }) => {
      await signIn(page);
      const courses = Array.from({ length: 50 }, (_, i) => ({
        name: `Course ${String(i + 1)} ${'x'.repeat(90)}`,
        costPerLearner: '1,000,000',
        learners: '25',
      }));
      const plan = await stored(page, SALES.id);
      await editStored(page, SALES.id, { input: { ...plan.input, courses } });
      await openPlan(page, SALES);
      const items = page.getByTestId('view-course');
      await expect(items).toHaveCount(50);
      await items.nth(49).scrollIntoViewIfNeeded();
      await expect(items.nth(49)).toContainText('Course 50');
      await expect(items.nth(49).getByTestId('view-course-cost')).toHaveText(await amount(page, 'SAR 25,000,000.00'));
      await expectNoHorizontalScroll(page);
    });

    // ---------- S-17: approve ----------

    test('S-17 #1, S-20 #7: Approve asks first; Cancel changes nothing; confirming approves and records Omar', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await button(page, t.approve).click();
      const dialog = page.getByRole('dialog', { name: t.approveConfirm });
      await expect(dialog).toBeVisible();
      await checkScreen(page);
      await dialog.getByRole('button', { name: t.cancel, exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
      expect((await stored(page, SALES.id)).status).toBe('submitted');

      await approve(page);
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusApproved);
      await expect(history(page).last()).toContainText(historyText(t.historyApproved, OMAR.name));
      const record = await stored(page, SALES.id);
      expect(record.status).toBe('approved');
      expect(record.history.at(-1)).toMatchObject({ action: 'approved', actorId: OMAR.id, actorName: OMAR.name });
      await checkScreen(page);
    });

    test('S-17 #2: an Approved plan shows no Approve or Return control', async ({ page }) => {
      await signIn(page);
      await openPlan(page, APPROVED);
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusApproved);
      await expectNoDecisionControls(page);
      await openPlan(page, RETURNED);
      await expectNoDecisionControls(page);
      await page.getByRole('link', { name: t.backToDecided }).click();
      await expect(heading(page)).toHaveText(t.decidedHeading);
    });

    test('S-17 #3: approving a plan that changed but is still Submitted says it changed, and changes nothing', async ({
      page,
    }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await editStored(page, SALES.id, { version: 2 });
      await button(page, t.approve).click();
      await page.getByRole('dialog').getByRole('button', { name: t.approve, exact: true }).click();
      await expect(errorMessage(page)).toContainText(t.decisionPlanChanged);
      expect((await stored(page, SALES.id)).status).toBe('submitted');
    });

    test('S-17 #3: approving a plan that stopped being Submitted after it was opened says so and changes nothing', async ({
      page,
    }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await editStored(page, SALES.id, { status: 'returned', version: 2 });
      await button(page, t.approve).click();
      await page.getByRole('dialog').getByRole('button', { name: t.approve, exact: true }).click();
      await expect(errorMessage(page)).toContainText(t.noLongerWaiting);
      const record = await stored(page, SALES.id);
      expect(record.status).toBe('returned');
      expect(record.history.some((entry) => entry.action === 'approved')).toBe(false);
      await checkScreen(page);
    });

    test('S-17 #4: the manager sees the approved plan read-only, with status Approved', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await approve(page);
      await button(page, t.signOut).click();
      await expect(heading(page)).toHaveText(t.signInHeading);
      await signInHere(page, LAYLA);
      await openPlan(page, SALES);
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusApproved);
      await expect(page.getByRole('textbox')).toHaveCount(0);
      await expect(button(page, t.saveChanges)).toHaveCount(0);
      await expectNoDecisionControls(page);
    });

    // ---------- S-18: return ----------

    test('S-18 #1, #2: Return shows a reason field with "0 / 500"; a 10-character reason returns the plan', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await button(page, t.returnPlan).click();
      await expect(reasonField(page)).toBeFocused();
      await expect(counter(page)).toHaveText(fill(t.reasonCounter, { count: '0', max: '500' }));
      await reasonField(page).fill('  Cut it 10!  ');
      await expect(counter(page)).toHaveText(fill(t.reasonCounter, { count: '10', max: '500' }));
      await checkScreen(page);
      await button(page, t.confirmReturn).click();
      await expect(statusMessage(page)).toHaveText(t.planReturned);
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusReturned);
      const last = history(page).last();
      await expect(last).toContainText(historyText(t.historyReturned, OMAR.name));
      await expect(last).toContainText('Cut it 10!');
      expect((await stored(page, SALES.id)).history.at(-1)).toMatchObject({
        action: 'returned',
        actorId: OMAR.id,
        reason: 'Cut it 10!',
      });
      await expectNoDecisionControls(page);
    });

    test('S-18 #3: a 9-character reason, or only spaces, is refused and the plan stays Submitted', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await startReturn(page, '123456789');
      await button(page, t.confirmReturn).click();
      await expect(page.getByText(reasonError, { exact: true })).toBeVisible();
      await expect(reasonField(page)).toBeFocused();
      await checkScreen(page);
      await reasonField(page).fill('            ');
      await button(page, t.confirmReturn).click();
      await expect(page.getByText(reasonError, { exact: true })).toBeVisible();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
      expect((await stored(page, SALES.id)).status).toBe('submitted');
    });

    test('S-18 #4: 500 characters are accepted; 501 pasted cannot be confirmed until cut to 500', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await startReturn(page, 'r'.repeat(501));
      await expect(counter(page)).toHaveText(fill(t.reasonCounter, { count: '501', max: '500' }));
      await reasonField(page).press('Tab');
      await expect(page.getByText(reasonError, { exact: true })).toBeVisible();
      await button(page, t.confirmReturn).click();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
      expect((await stored(page, SALES.id)).status).toBe('submitted');

      await reasonField(page).press('End');
      await reasonField(page).press('Backspace');
      await expect(page.getByText(reasonError, { exact: true })).toHaveCount(0);
      await button(page, t.confirmReturn).click();
      await expect(statusMessage(page)).toHaveText(t.planReturned);
      expect((await stored(page, SALES.id)).history.at(-1)?.reason).toBe('r'.repeat(500));
    });

    test('S-18 #5: cancelling a return keeps the plan Submitted and discards the reason', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await startReturn(page, 'A reason I no longer want');
      await button(page, t.cancel).click();
      await expect(reasonField(page)).toHaveCount(0);
      await expect(button(page, t.returnPlan)).toBeFocused();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
      await button(page, t.returnPlan).click();
      await expect(reasonField(page)).toHaveValue('');
      expect((await stored(page, SALES.id)).status).toBe('submitted');
    });

    test('S-18 #6: returning a plan that stopped being Submitted after it was opened says so and changes nothing', async ({
      page,
    }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await editStored(page, SALES.id, { status: 'approved', version: 2 });
      await startReturn(page, 'Please reduce the learners');
      await button(page, t.confirmReturn).click();
      await expect(errorMessage(page)).toContainText(t.noLongerWaiting);
      await expect(reasonField(page)).toHaveValue('Please reduce the learners');
      const record = await stored(page, SALES.id);
      expect(record.status).toBe('approved');
      expect(record.history.some((entry) => entry.action === 'returned')).toBe(false);
    });

    test('S-18 #7: leaving with a half-typed reason asks first; Stay keeps it, Leave goes', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await startReturn(page, 'Half-typed reason');
      const back = page.getByRole('link', { name: t.backToAwaitingDecision });
      await back.click();
      const dialog = page.getByRole('dialog', { name: t.leaveConfirm });
      await expect(dialog).toBeVisible();
      await checkScreen(page);
      await dialog.getByRole('button', { name: t.stay, exact: true }).click();
      await expect(heading(page)).toHaveText(SALES.name);
      await expect(reasonField(page)).toHaveValue('Half-typed reason');

      await back.click();
      await page.getByRole('dialog', { name: t.leaveConfirm }).getByRole('button', { name: t.leave, exact: true }).click();
      await expect(heading(page)).toHaveText(t.awaitingDecisionHeading);
    });

    // ---------- S-19: history ----------

    test('S-19 #1: submitted, returned, resubmitted and approved: five entries, oldest first, each with actor and time', async ({
      page,
    }) => {
      await signIn(page);
      await openPlan(page, DIGITAL);
      await approve(page);
      const entries = history(page);
      await expect(entries).toHaveCount(5);
      const expected = [
        historyText(t.historyCreated, LAYLA.name),
        historyText(t.historySubmitted, LAYLA.name),
        historyText(t.historyReturned, OMAR.name),
        historyText(t.historyResubmitted, LAYLA.name),
        historyText(t.historyApproved, OMAR.name),
      ];
      for (const [index, text] of expected.entries()) {
        await expect(entries.nth(index).locator('.history__what')).toHaveText(text);
        await expect(entries.nth(index).locator('.history__when')).toContainText('2026');
      }
      await expect(entries.nth(2)).toContainText('Reduce Digital Recruitment to 25 learners and resubmit.');
    });

    test('S-19 #2: a plan returned twice shows each return with its own reason', async ({ page }) => {
      await signIn(page);
      const at = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3_600_000).toISOString();
      await editStored(page, DIGITAL.id, { submittedAt: at(1), updatedAt: at(1) }, [
        { action: 'returned', actorId: OMAR.id, actorName: OMAR.name, at: at(3), reason: 'Second round: add a start date' },
        { action: 'resubmitted', actorId: 'manager-layla', actorName: LAYLA.name, at: at(1) },
      ]);
      await openPlan(page, DIGITAL);
      const returns = history(page).filter({ hasText: historyText(t.historyReturned, OMAR.name) });
      await expect(returns).toHaveCount(2);
      await expect(returns.nth(0)).toContainText('Reduce Digital Recruitment to 25 learners and resubmit.');
      await expect(returns.nth(1)).toContainText('Second round: add a start date');
    });

    test('S-19 #3: a plan never returned has no return entries and no empty reason', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await expect(history(page)).toHaveCount(2);
      await expect(history(page).filter({ hasText: t.historyReturned })).toHaveCount(0);
      await expect(page.getByTestId('history').locator('.reason-text')).toHaveCount(0);
    });

    // ---------- S-21 #4 ----------

    test('S-21 #4: switching language while typing a return reason keeps the text', async ({ page }) => {
      await signIn(page);
      await openPlan(page, SALES);
      await startReturn(page, 'سبب مكتوب جزئيًا');
      const other = language === 'en' ? ar : en;
      await button(page, t.languageSwitch).click();
      const otherField = page.getByLabel(other.returnReasonLabel, { exact: true });
      await expect(otherField).toHaveValue('سبب مكتوب جزئيًا');
    });
  });
}

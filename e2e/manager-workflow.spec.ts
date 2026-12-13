// Slice 5: the manager workflow (S-6, S-7, S-9, S-10, S-11, S-14 #6), in English and Arabic, at every viewport.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';
import { expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';
import { amountIn, fill, percentIn } from './helpers/intl';

const MESSAGES = { en, ar } as const;
const LOCALES = { en: 'en-US', ar: 'ar-EG' } as const;
const LAYLA = { name: 'Layla Hassan', email: 'layla.manager@demo.example', password: 'Demo-Manager-2026' };
const OMAR = 'Omar Saeed';

/** The demo manager's sample plans (DR-1), newest first by last update (S-9 #1). */
const LAYLA_SAMPLES_NEWEST_FIRST = [
  'Leadership programme',
  'Customer service refresh',
  'Sales onboarding',
  'Digital skills for HR',
  'Finance team upskilling',
];

interface PlanFields {
  name: string;
  start?: string;
  end?: string;
  teamSize?: string;
  budget?: string;
  courses?: { name: string; cost: string; learners: string }[];
}

const PLAN_E: Required<PlanFields> = {
  name: 'Sales onboarding',
  start: '2027-01-01',
  end: '2027-03-31',
  teamSize: '25',
  budget: '40000',
  courses: [
    { name: 'Leadership Essentials', cost: '1200', learners: '25' },
    { name: 'Excel for Analysts', cost: '800', learners: '10' },
  ],
};

for (const language of ['en', 'ar'] as const) {
  const t = MESSAGES[language];

  test.describe(`manager workflow, ${language}`, () => {
    test.use({ locale: LOCALES[language] });

    /** Sets the interface language once per tab, and optionally a signed-in manager with no sample plans. */
    async function start(page: Page, { signedIn = true } = {}) {
      await page.addInitScript(
        ([lang, session]) => {
          if (!sessionStorage.getItem('tbc.test.language')) {
            localStorage.setItem('tbc.language', lang);
            if (session) localStorage.setItem('tbc.session', 'manager-layla');
            sessionStorage.setItem('tbc.test.language', lang);
          }
        },
        [language, signedIn] as const,
      );
    }

    /** Signs in through the sign-in screen, so the sample plans load (DR-1). */
    async function signInAsLayla(page: Page) {
      await page.goto('/#/sign-in');
      await page.getByLabel(t.emailLabel, { exact: true }).fill(LAYLA.email);
      await page.getByLabel(t.passwordLabel, { exact: true }).fill(LAYLA.password);
      await page.getByRole('button', { name: t.signInButton, exact: true }).click();
      await expect(heading(page)).toHaveText(t.myPlansHeading);
    }

    // ---------- Helpers ----------

    const heading = (page: Page) => page.getByRole('heading', { level: 1 });
    const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
    const planName = (page: Page) => field(page, t.planNameLabel);
    const budget = (page: Page, currency = 'SAR') => field(page, fill(t.budgetLabel, { currency }));
    const course = (page: Page, n: number) =>
      page.getByRole('group', { name: fill(t.courseLegend, { number: String(n) }), exact: true });
    const learners = (page: Page, n: number) => course(page, n).getByLabel(t.learnersLabel, { exact: true });
    const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
    const statusMessage = (page: Page) => page.getByTestId('plan-status-message');
    const errorMessage = (page: Page) => page.getByTestId('plan-error-message');
    const history = (page: Page) => page.getByTestId('history-entry');
    const rows = (page: Page) => page.getByTestId('plan-row');
    const dialog = (page: Page) => page.getByRole('dialog');
    const historyText = (action: string, name: string) => fill(t.historyBy, { action, name });

    async function enter(locator: Locator, value: string) {
      await locator.fill(value);
      await locator.press('Tab');
    }

    async function enterDate(locator: Locator, value: string) {
      await locator.fill(value);
      await locator.blur();
    }

    async function typePlan(page: Page, plan: PlanFields) {
      await enter(planName(page), plan.name);
      if (plan.start) await enterDate(field(page, t.periodStartLabel), plan.start);
      if (plan.end) await enterDate(field(page, t.periodEndLabel), plan.end);
      if (plan.teamSize) await enter(field(page, t.teamSizeLabel), plan.teamSize);
      if (plan.budget) await enter(budget(page), plan.budget);
      for (const [index, c] of (plan.courses ?? []).entries()) {
        const n = index + 1;
        if (n > 1) await button(page, t.addCourse).click();
        await enter(course(page, n).getByLabel(t.courseNameLabel, { exact: true }), c.name);
        await enter(course(page, n).getByLabel(fill(t.costPerLearnerLabel, { currency: 'SAR' }), { exact: true }), c.cost);
        await enter(learners(page, n), c.learners);
      }
    }

    /** Creates a Draft through the editor and returns its id. */
    async function createDraft(page: Page, plan: PlanFields = PLAN_E): Promise<string> {
      await page.goto('/#/plans/new');
      await expect(heading(page)).toHaveText(t.newPlanHeading);
      await typePlan(page, plan);
      await button(page, t.saveDraft).click();
      await expect(statusMessage(page)).toHaveText(t.draftSaved);
      await expect(page).toHaveURL(/#\/plans\/[^/]+$/);
      const id = decodeURIComponent(new URL(page.url()).hash.replace('#/plans/', ''));
      expect(id).not.toBe('new');
      return id;
    }

    async function checkScreen(page: Page) {
      await expectNoSeriousAxeViolations(page);
      await expectNoHorizontalScroll(page);
    }

    async function expectReadOnly(page: Page) {
      await expect(page.getByRole('textbox')).toHaveCount(0);
      await expect(page.getByRole('combobox')).toHaveCount(0);
      for (const name of [t.saveDraft, t.saveChanges, t.submitForApproval, t.resubmitForApproval]) {
        await expect(button(page, name)).toHaveCount(0);
      }
      await expect(page.getByRole('button', { name: /delete/i })).toHaveCount(0);
    }

    /** Edits a stored plan in place, as another tab or the Approver would (slice 6 builds those screens). */
    async function editStored(page: Page, id: string, patch: Record<string, unknown>, addHistory: object[] = []) {
      await page.evaluate(
        ([key, changes, entries]) => {
          const plan = JSON.parse(localStorage.getItem(key) ?? 'null') as { history: object[] };
          localStorage.setItem(key, JSON.stringify({ ...plan, ...changes, history: [...plan.history, ...entries] }));
        },
        [`tbc.plan.${id}`, patch, addHistory] as const,
      );
    }

    // ---------- S-6: save a draft ----------

    test('S-6 #1: saving "Sales onboarding" shows "Draft saved", lists it as Draft, and records "Created"', async ({ page }) => {
      await start(page);
      await createDraft(page);
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusDraft);
      await expect(history(page)).toHaveCount(1);
      await expect(history(page).first()).toContainText(historyText(t.historyCreated, LAYLA.name));
      await expect(history(page).first()).toContainText(/\d{2}:\d{2}/);
      await checkScreen(page);

      await page.goto('/#/plans');
      await expect(rows(page)).toHaveCount(1);
      await expect(rows(page).first()).toContainText(PLAN_E.name);
      await expect(rows(page).first().getByTestId('plan-status')).toHaveText(t.statusDraft);
      await checkScreen(page);
    });

    test('S-6 #2, #4: after signing out and in, the draft shows exactly what was saved, empty fields included', async ({ page }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      const draft: PlanFields = {
        name: 'Half-finished plan',
        start: '2027-02-01',
        teamSize: '12',
        courses: [
          { name: 'Negotiation', cost: '1,250.50', learners: '' },
          { name: '', cost: '', learners: '3' },
        ],
      };
      const id = await createDraft(page, draft);

      await button(page, t.signOut).click();
      await signInAsLayla(page);
      await page.goto(`/#/plans/${id}`);
      await expect(planName(page)).toHaveValue('Half-finished plan');
      await expect(field(page, t.periodStartLabel)).toHaveValue('2027-02-01');
      await expect(field(page, t.periodEndLabel)).toHaveValue('');
      await expect(field(page, t.teamSizeLabel)).toHaveValue('12');
      await expect(budget(page)).toHaveValue('');
      await expect(course(page, 1).getByLabel(t.courseNameLabel, { exact: true })).toHaveValue('Negotiation');
      await expect(course(page, 1).getByLabel(fill(t.costPerLearnerLabel, { currency: 'SAR' }), { exact: true })).toHaveValue(
        '1,250.50',
      );
      await expect(learners(page, 1)).toHaveValue('');
      await expect(course(page, 2).getByLabel(t.courseNameLabel, { exact: true })).toHaveValue('');
      await expect(learners(page, 2)).toHaveValue('3');
    });

    test('S-6 #3: with no plan name, Save shows "Plan name is required." and saves nothing', async ({ page }) => {
      await start(page);
      await page.goto('/#/plans/new');
      await enter(field(page, t.teamSizeLabel), '25');
      await button(page, t.saveDraft).click();
      await expect(planName(page)).toHaveAccessibleDescription(t.errorPlanNameRequired);
      await expect(planName(page)).toBeFocused();
      await expect(errorMessage(page)).toHaveText(t.fixBeforeSaving);
      await expect(page).toHaveURL(/#\/plans\/new$/);
      expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('tbc.plan.')))).toEqual([]);
    });

    test('S-6 #5, A.3 #2: an invalid value blocks saving, and every invalid field shows its message at once', async ({ page }) => {
      await start(page);
      await page.goto('/#/plans/new');
      await typePlan(page, { ...PLAN_E, courses: [{ name: 'Leadership Essentials', cost: '1200', learners: '25' }] });
      // Two problems typed without leaving the fields, so neither message shows yet.
      await learners(page, 1).fill('26');
      await budget(page).fill('abc');
      await button(page, t.saveDraft).click();
      await expect(errorMessage(page)).toHaveText(t.fixBeforeSaving);
      await expect(budget(page)).toHaveAttribute('aria-invalid', 'true');
      await expect(learners(page, 1)).toHaveAccessibleDescription(fill(t.errorLearners, { max: '25' }));
      await expect(budget(page)).toBeFocused();
      await expect(page).toHaveURL(/#\/plans\/new$/);
      await checkScreen(page);
    });

    test('S-6 #7: leaving with unsaved changes asks first; Stay keeps every entry, Leave goes', async ({ page }) => {
      await start(page);
      await page.goto('/#/plans');
      await page.getByRole('link', { name: t.newPlanHeading }).first().click();
      await expect(heading(page)).toHaveText(t.newPlanHeading);
      await planName(page).fill('Unsaved plan');
      await field(page, t.teamSizeLabel).fill('7');

      // Back button.
      await page.goBack();
      await expect(dialog(page)).toBeVisible();
      await expect(dialog(page)).toContainText(t.leaveConfirm);
      await checkScreen(page);
      await button(page, t.stay).click();
      await expect(dialog(page)).toBeHidden();
      await expect(page).toHaveURL(/#\/plans\/new$/);
      await expect(planName(page)).toHaveValue('Unsaved plan');
      await expect(field(page, t.teamSizeLabel)).toHaveValue('7');

      // Reloading or closing the tab: the browser's own warning.
      const browserWarning = new Promise<string>((resolve) => {
        page.once('dialog', (d) => {
          resolve(d.type());
          void d.dismiss();
        });
      });
      await page.close({ runBeforeUnload: true });
      expect(await browserWarning).toBe('beforeunload');
    });

    test('S-6 #7: "Back to my plans" on a new plan asks first with unsaved changes; Stay keeps them, Leave goes', async ({
      page,
    }) => {
      await start(page);
      const back = page.getByRole('link', { name: t.backToMyPlans, exact: true });

      // Nothing typed: the link leaves at once.
      await page.goto('/#/plans/new');
      await expect(heading(page)).toHaveText(t.newPlanHeading);
      await back.click();
      await expect(heading(page)).toHaveText(t.myPlansHeading);
      await expect(dialog(page)).toBeHidden();

      await page.goto('/#/plans/new');
      await planName(page).fill('Unsaved plan');
      await back.click();
      await expect(dialog(page)).toContainText(t.leaveConfirm);
      await button(page, t.stay).click();
      await expect(dialog(page)).toBeHidden();
      await expect(page).toHaveURL(/#\/plans\/new$/);
      await expect(planName(page)).toHaveValue('Unsaved plan');
      await checkScreen(page);

      await back.click();
      await button(page, t.leave).click();
      await expect(heading(page)).toHaveText(t.myPlansHeading);

      // The arrow points back in the reading direction (S-13 #5).
      const transform = await page.evaluate(() => {
        location.hash = '#/plans/new';
        return new Promise<string>((resolve) => {
          requestAnimationFrame(() => {
            const icon = document.querySelector('.back-link .icon--mirror');
            resolve(icon ? getComputedStyle(icon).transform : 'missing');
          });
        });
      });
      expect(transform).toBe(language === 'ar' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none');
    });

    test('S-6 #7: every saved plan, in any status, has "Back to my plans"; an edited plan asks first', async ({ page }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      const back = page.getByRole('link', { name: t.backToMyPlans, exact: true });
      for (const name of LAYLA_SAMPLES_NEWEST_FIRST) {
        await rows(page).filter({ hasText: name }).getByRole('link').click();
        await expect(heading(page)).toHaveText(name);
        await back.click();
        await expect(heading(page)).toHaveText(t.myPlansHeading);
      }

      // An editable plan with an unsaved edit goes through the leave prompt.
      await rows(page).filter({ hasText: 'Customer service refresh' }).getByRole('link').click();
      await enter(planName(page), 'Edited but not saved');
      await back.click();
      await expect(dialog(page)).toContainText(t.leaveConfirm);
      await button(page, t.stay).click();
      await expect(planName(page)).toHaveValue('Edited but not saved');
      await back.click();
      await button(page, t.leave).click();
      await expect(heading(page)).toHaveText(t.myPlansHeading);
      await expect(rows(page).filter({ hasText: 'Edited but not saved' })).toHaveCount(0);
    });

    test('S-6 #7: Leave after Back goes back without adding a history entry', async ({ page }) => {
      await start(page);
      await page.goto('/#/plans');
      await page.getByRole('link', { name: t.newPlanHeading }).first().click();
      await planName(page).fill('Unsaved plan');
      await page.goBack();
      await button(page, t.leave).click();
      await expect(page).toHaveURL(/#\/plans$/);
      await expect(heading(page)).toHaveText(t.myPlansHeading);
      // The New plan entry is still the next one, as after an ordinary Back.
      await page.goForward();
      await expect(page).toHaveURL(/#\/plans\/new$/);
      await expect(heading(page)).toHaveText(t.newPlanHeading);
    });

    test('S-6 #7: signing out with unsaved changes asks first, and Leave signs out', async ({ page }) => {
      await start(page);
      await page.goto('/#/plans/new');
      await planName(page).fill('Unsaved plan');
      await button(page, t.signOut).click();
      await expect(dialog(page)).toContainText(t.leaveConfirm);
      await button(page, t.leave).click();
      await expect(heading(page)).toHaveText(t.signInHeading);
    });

    test('S-6 #8: when storage is full, Save says so and every entry stays on screen', async ({ page }) => {
      await start(page);
      await page.goto('/#/plans/new');
      await typePlan(page, PLAN_E);
      await page.evaluate(() => {
        const setItem = Storage.prototype.setItem.bind(localStorage);
        Storage.prototype.setItem = function (key: string, value: string) {
          if (key.startsWith('tbc.plan.')) throw new DOMException('Quota exceeded', 'QuotaExceededError');
          setItem(key, value);
        };
      });
      await button(page, t.saveDraft).click();
      await expect(errorMessage(page)).toHaveText(t.saveFailed);
      await expect(page).toHaveURL(/#\/plans\/new$/);
      await expect(planName(page)).toHaveValue(PLAN_E.name);
      await expect(budget(page)).toHaveValue('40,000');
    });

    test('S-6 #8: a new plan saved but not submitted opens as its Draft and says it was not submitted', async ({ page }) => {
      await start(page);
      await page.goto('/#/plans/new');
      await typePlan(page, PLAN_E);
      // The first plan write (create) succeeds; the second (submit) fails, as if storage filled up.
      await page.evaluate(() => {
        const setItem = Storage.prototype.setItem.bind(localStorage);
        let writes = 0;
        Storage.prototype.setItem = function (key: string, value: string) {
          if (key.startsWith('tbc.plan.') && ++writes > 1) throw new DOMException('Quota exceeded', 'QuotaExceededError');
          setItem(key, value);
        };
      });
      await button(page, t.submitForApproval).click();
      await expect(errorMessage(page)).toHaveText(t.draftSavedNotSubmitted);
      await expect(page).toHaveURL(/#\/plans\/(?!new)[^/]+$/);
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusDraft);
      await expect(planName(page)).toHaveValue(PLAN_E.name);
    });

    test('S-6 #9, A.4 #1: a plan changed elsewhere after it was opened is not saved; Reload shows the latest', async ({
      page,
      context,
    }) => {
      // Two tabs and an axe scan take longer than 30 s in WebKit when other tests run alongside.
      test.setTimeout(60_000);
      await start(page);
      const id = await createDraft(page);
      const other = await context.newPage();
      await other.goto(`/#/plans/${id}`);
      await expect(planName(other)).toHaveValue(PLAN_E.name);

      // WebKit pauses a page in the background, so each tab is brought to the front before it is used.
      await page.bringToFront();
      await enter(planName(page), 'Changed in the first tab');
      await button(page, t.saveDraft).click();
      await expect(statusMessage(page)).toHaveText(t.draftSaved);

      await other.bringToFront();
      await enter(planName(other), 'Changed in the second tab');
      await button(other, t.saveDraft).click();
      await expect(errorMessage(other)).toContainText(t.planConflict);
      await expect(planName(other)).toHaveValue('Changed in the second tab');
      await checkScreen(other);
      await button(other, t.reload).click();
      await expect(planName(other)).toHaveValue('Changed in the first tab');
    });

    // ---------- S-7: submit ----------

    test('S-7 #1, #5: a valid draft within budget is submitted, recorded, and shown read-only', async ({ page }) => {
      await start(page);
      await createDraft(page);
      await button(page, t.submitForApproval).click();
      await expect(statusMessage(page)).toHaveText(t.planSubmitted);
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
      await expect(history(page)).toHaveCount(2);
      await expect(history(page).nth(1)).toContainText(historyText(t.historySubmitted, LAYLA.name));
      await expectReadOnly(page);
      await checkScreen(page);
      // S-7 #5: opened again, it is still read-only.
      await page.reload();
      await expect(heading(page)).toHaveText(PLAN_E.name);
      await expectReadOnly(page);
    });

    test('S-7 #2: an over-budget draft asks first; Cancel keeps it a Draft, confirming submits it', async ({ page }) => {
      await start(page);
      await createDraft(page, { ...PLAN_E, budget: '30000' });
      const question = fill(t.overBudgetConfirm, {
        amount: await amountIn(page, language, 'SAR 8,000.00'),
        percent: await percentIn(page, language, '26.7%'),
      });

      await button(page, t.submitForApproval).click();
      await expect(dialog(page)).toContainText(question);
      await checkScreen(page);
      await button(page, t.cancel).click();
      await expect(dialog(page)).toBeHidden();
      await expect(button(page, t.submitForApproval)).toBeFocused();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusDraft);
      await expect(history(page)).toHaveCount(1);

      await button(page, t.submitForApproval).click();
      await button(page, t.submitAnyway).click();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
    });

    test('S-7 #3, #4: an incomplete draft is not submitted; every problem is marked, focus goes to the first; fixed, it submits', async ({
      page,
    }) => {
      await start(page);
      await createDraft(page, { name: 'Needs work' });
      await button(page, t.submitForApproval).click();
      await expect(errorMessage(page)).toHaveText(t.fixBeforeSubmitting);
      await expect(field(page, t.periodStartLabel)).toBeFocused();
      for (const locator of [
        field(page, t.periodStartLabel),
        field(page, t.periodEndLabel),
        field(page, t.teamSizeLabel),
        budget(page),
        course(page, 1).getByLabel(t.courseNameLabel, { exact: true }),
        learners(page, 1),
      ]) {
        await expect(locator).toHaveAttribute('aria-invalid', 'true');
      }
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusDraft);

      // S-7 #4
      await typePlan(page, { ...PLAN_E, name: 'Needs work' });
      await button(page, t.submitForApproval).click();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
    });

    test('S-7 #6: unsaved changes are part of the submitted plan', async ({ page }) => {
      await start(page);
      await createDraft(page);
      await enter(budget(page), '45000');
      await button(page, t.submitForApproval).click();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
      await expect(page.getByTestId('view-budget')).toHaveText(await amountIn(page, language, 'SAR 45,000.00'));
    });

    // ---------- S-9 and S-14 #6: my plan list ----------

    test('S-9 #1, #2, #5: my list shows only my plans, newest first, with figures, status and an over-budget marker', async ({
      page,
    }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      await expect(rows(page)).toHaveCount(LAYLA_SAMPLES_NEWEST_FIRST.length);
      await expect(rows(page).locator('h2')).toHaveText(LAYLA_SAMPLES_NEWEST_FIRST);
      // S-9 #5: none of Karim Nabil's plans.
      await expect(page.getByText('Warehouse safety refresher')).toHaveCount(0);
      await expect(page.getByText('برنامج تطوير المشرفين')).toHaveCount(0);

      const sales = rows(page).filter({ hasText: 'Sales onboarding' });
      await expect(sales.getByTestId('plan-row-total')).toHaveText(await amountIn(page, language, 'SAR 38,000.00'));
      await expect(sales.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
      const period = await page.evaluate(
        (locale) =>
          new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).formatRange(
            new Date('2027-01-01T00:00:00Z'),
            new Date('2027-03-31T00:00:00Z'),
          ),
        language === 'en' ? 'en-GB' : 'ar-u-nu-latn',
      );
      await expect(sales).toContainText(t.periodLabel);
      await expect(sales).toContainText(period);
      await expect(sales).toContainText(t.lastUpdatedLabel);
      // S-9 #2: the over-budget plans are marked; the others are not.
      await expect(sales.getByTestId('plan-row-over-budget')).toHaveText(t.overBudgetMarker);
      await expect(rows(page).filter({ hasText: 'Leadership programme' }).getByTestId('plan-row-over-budget')).toHaveCount(1);
      await expect(rows(page).filter({ hasText: 'Digital skills for HR' }).getByTestId('plan-row-over-budget')).toHaveCount(0);
      await checkScreen(page);
    });

    test('S-9 #3: filtering by Returned shows only Returned plans; All shows every plan again', async ({ page }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      await field(page, t.filterLabel).selectOption({ label: t.statusReturned });
      await expect(rows(page).locator('h2')).toHaveText(['Leadership programme']);
      await field(page, t.filterLabel).selectOption({ label: t.filterAll });
      await expect(rows(page)).toHaveCount(LAYLA_SAMPLES_NEWEST_FIRST.length);
    });

    test('S-9 #4: with no plans, the list says so and offers a new plan', async ({ page }) => {
      await start(page);
      await page.goto('/#/plans');
      await expect(page.getByText(t.noPlans, { exact: true })).toBeVisible();
      await page.getByRole('link', { name: t.newPlanHeading }).last().click();
      await expect(heading(page)).toHaveText(t.newPlanHeading);
    });

    test('S-9 #6: a 100-character name wraps in full, with no horizontal scrolling', async ({ page }) => {
      await start(page);
      const longName = 'Leadership and communication programme for regional sales managers across the Gulf, 2027 cohort A1 B';
      expect(Array.from(longName)).toHaveLength(100);
      await createDraft(page, { name: longName });
      await page.goto('/#/plans');
      await expect(rows(page).first().getByRole('link')).toHaveText(longName);
      await expectNoHorizontalScroll(page);
    });

    test.describe('in a time zone where both plans show the same local date', () => {
      test.use({ timezoneId: 'Pacific/Kiritimati' });

      test('S-14 #6: the plan updated at 00:15Z comes before the one updated at 23:30Z the day before', async ({ page }) => {
        await start(page);
        const late = await createDraft(page, { name: 'Updated 23:30Z' });
        const early = await createDraft(page, { name: 'Updated 00:15Z' });
        await editStored(page, late, { updatedAt: '2026-12-12T23:30:00.000Z' });
        await editStored(page, early, { updatedAt: '2026-12-13T00:15:00.000Z' });
        await page.goto('/#/plans');
        await expect(rows(page).locator('h2')).toHaveText(['Updated 00:15Z', 'Updated 23:30Z']);
        const dates = await rows(page).getByTestId('plan-row-updated').allTextContents();
        expect(dates[0]).toBe(dates[1]);
      });
    });

    test('GR-6 #5: a damaged stored plan is skipped, the list says so, and the rest still show', async ({ page }) => {
      await start(page);
      await createDraft(page);
      await page.evaluate(() => {
        localStorage.setItem('tbc.plan.damaged', '{not json');
      });
      await page.goto('/#/plans');
      await expect(page.getByRole('alert')).toHaveText(t.storageUnreadable);
      await expect(rows(page)).toHaveCount(1);
    });

    // ---------- S-10 and S-11: returned plans ----------

    test('S-10 #1, S-11 #1: a returned plan shows the reason, the Approver and the time at the top, and stays editable', async ({
      page,
    }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      await rows(page).filter({ hasText: 'Leadership programme' }).getByRole('link').click();
      const banner = page.getByTestId('returned-banner');
      await expect(banner).toContainText(t.returnedHeading);
      await expect(banner).toContainText(OMAR);
      await expect(page.getByTestId('return-reason')).toHaveText(/^Please bring the total within the KWD 2,500\.000 budget/);
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusReturned);
      await expect(planName(page)).toBeEditable();
      await enter(learners(page, 2), '4');
      await expect(banner).toBeVisible();
      await checkScreen(page);
    });

    test('S-10 #2, #3: two returns are listed in order with their own reasons; line breaks and markup stay as text', async ({
      page,
    }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      const reason = 'First line\n<script>window.injected = true</script> <img src=x onerror=alert(1)>';
      const at = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3_600_000).toISOString();
      await editStored(page, 'sample-layla-returned', { updatedAt: at(2), decidedAt: at(2) }, [
        { action: 'resubmitted', actorId: 'manager-layla', actorName: LAYLA.name, at: at(3) },
        { action: 'returned', actorId: 'approver-omar', actorName: OMAR, at: at(2), reason },
      ]);
      await page.goto('/#/plans/sample-layla-returned');
      await expect(page.getByTestId('return-reason')).toHaveText(reason, { useInnerText: true });
      expect(await page.evaluate(() => (window as unknown as { injected?: boolean }).injected)).toBeUndefined();
      await expect(page.locator('main img')).toHaveCount(0);

      const returns = history(page).filter({ hasText: historyText(t.historyReturned, OMAR) });
      await expect(returns).toHaveCount(2);
      await expect(returns.nth(0)).toContainText('Please bring the total within');
      await expect(returns.nth(1)).toContainText('First line');
    });

    test('S-11 #2: saving a returned plan keeps it Returned with the changes', async ({ page }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      await page.goto('/#/plans/sample-layla-returned');
      await enter(learners(page, 2), '4');
      await expect(button(page, t.saveDraft)).toHaveCount(0);
      await button(page, t.saveChanges).click();
      await expect(statusMessage(page)).toHaveText(t.changesSaved);
      await page.reload();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusReturned);
      await expect(learners(page, 2)).toHaveValue('4');
      await expect(history(page)).toHaveCount(3);
    });

    test('S-11 #3: a valid returned plan is resubmitted; "Resubmitted" is added and earlier entries kept', async ({ page }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      await page.goto('/#/plans/sample-layla-returned');
      // Within the KWD 2,500.000 budget: 180.500 × 10 + 95.250 × 6 = 2,376.500.
      await enter(learners(page, 1), '10');
      await button(page, t.resubmitForApproval).click();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
      await expect(history(page)).toHaveCount(4);
      await expect(history(page).nth(0)).toContainText(historyText(t.historyCreated, LAYLA.name));
      await expect(history(page).nth(2)).toContainText(historyText(t.historyReturned, OMAR));
      await expect(history(page).nth(3)).toContainText(historyText(t.historyResubmitted, LAYLA.name));
    });

    test('S-11 #4: a returned plan with an invalid field is not resubmitted', async ({ page }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      await page.goto('/#/plans/sample-layla-returned');
      await enter(learners(page, 1), '16');
      await button(page, t.resubmitForApproval).click();
      await expect(errorMessage(page)).toHaveText(t.fixBeforeSubmitting);
      await expect(learners(page, 1)).toBeFocused();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusReturned);
    });

    test('S-11 #5: a returned plan still over budget asks the same question as S-7 before resubmitting', async ({ page }) => {
      await start(page, { signedIn: false });
      await signInAsLayla(page);
      await page.goto('/#/plans/sample-layla-returned');
      // 180.500 × 15 + 95.250 × 6 = 3,279.000 against 2,500.000: over by 779.000 (31.2%).
      await button(page, t.resubmitForApproval).click();
      await expect(dialog(page)).toContainText(
        fill(t.overBudgetConfirm, {
          amount: await amountIn(page, language, 'KWD 779.000'),
          percent: await percentIn(page, language, '31.2%'),
        }),
      );
      await button(page, t.submitAnyway).click();
      await expect(page.getByTestId('plan-status')).toHaveText(t.statusSubmitted);
    });
  });
}

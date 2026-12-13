// Slice 4: the calculator screen (S-1 to S-5, S-14 #1–#4), in English and Arabic, at every viewport.
// English figures are the literal texts of the acceptance criteria. Arabic figures are what the
// browser's own Intl formatting for Arabic with Latin digits produces for the same values (S-14 #2).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';
import { collectPageErrors, expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';

const MESSAGES = { en, ar } as const;
const LOCALES = { en: 'en-US', ar: 'ar-EG' } as const;
const ARABIC_INDIC = /[٠-٩۰-۹]/;
const isCI = Boolean(process.env.CI);
/** GR-5 #1: 100 ms, measured inside the page. Shared CI runners are slower, so CI allows 200 ms. */
const UPDATE_LIMIT_MS = isCI ? 200 : 100;

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);

/** Plan E (A.2). */
const PLAN_E = {
  teamSize: '25',
  courses: [
    { name: 'Leadership Essentials', cost: '1200', learners: '25' },
    { name: 'Excel for Analysts', cost: '800', learners: '10' },
  ],
};

for (const language of ['en', 'ar'] as const) {
  const t = MESSAGES[language];

  test.describe(`calculator, ${language}`, () => {
    test.use({ locale: LOCALES[language] });

    test.beforeEach(async ({ page }) => {
      // Signed in as the demo L&D Manager (slice 3 covers signing in), in the language under test.
      await page.addInitScript((lang) => {
        localStorage.setItem('tbc.session', 'manager-layla');
        if (!sessionStorage.getItem('tbc.test.language')) {
          localStorage.setItem('tbc.language', lang);
          sessionStorage.setItem('tbc.test.language', lang);
        }
      }, language);
      await page.goto('/#/plans/new');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.newPlanHeading);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
    });

    // ---------- Helpers ----------

    const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
    const teamSize = (page: Page) => field(page, t.teamSizeLabel);
    const budget = (page: Page, currency = 'SAR') => field(page, fill(t.budgetLabel, { currency }));
    const currency = (page: Page) => field(page, t.currencyLabel);
    const course = (page: Page, number: number) =>
      page.getByRole('group', { name: fill(t.courseLegend, { number: String(number) }), exact: true });
    const courseName = (page: Page, n: number) => course(page, n).getByLabel(t.courseNameLabel, { exact: true });
    const cost = (page: Page, n: number, code = 'SAR') =>
      course(page, n).getByLabel(fill(t.costPerLearnerLabel, { currency: code }), { exact: true });
    const learners = (page: Page, n: number) => course(page, n).getByLabel(t.learnersLabel, { exact: true });
    const courseCost = (page: Page, n: number) => course(page, n).getByTestId('course-cost');
    const addCourse = (page: Page) => page.getByRole('button', { name: t.addCourse, exact: true });
    const figure = (page: Page, id: string) => page.getByTestId(id);
    const warning = (page: Page) => page.getByTestId('over-budget-warning');

    /** Types a value and leaves the field, as a user tabbing on would. */
    async function enter(locator: Locator, value: string) {
      await locator.fill(value);
      await locator.press('Tab');
    }

    /** Picks a date and leaves the field. In Chromium, Tab moves between a date's parts, so blur instead. */
    async function enterDate(locator: Locator, value: string) {
      await locator.fill(value);
      await locator.blur();
    }

    async function typePlanE(page: Page, { leave = true } = {}) {
      const put = leave ? enter : (locator: Locator, value: string) => locator.fill(value);
      await put(teamSize(page), PLAN_E.teamSize);
      for (const [index, c] of PLAN_E.courses.entries()) {
        const n = index + 1;
        if (n > 1) await addCourse(page).click();
        await put(courseName(page, n), c.name);
        await put(cost(page, n), c.cost);
        await put(learners(page, n), c.learners);
      }
    }

    /** "SAR 38,000.00" as shown in the interface language. */
    async function amount(page: Page, english: string): Promise<string> {
      if (language === 'en') return english;
      const match = /^([A-Z]{3}) ([\d,]+\.(\d+))$/.exec(english);
      if (!match) throw new Error(`Not an amount: ${english}`);
      const [, code = '', number = '', fraction = ''] = match;
      return page.evaluate(
        ([c, value, places]) =>
          new Intl.NumberFormat('ar-u-nu-latn', {
            style: 'currency',
            currency: c,
            minimumFractionDigits: places,
            maximumFractionDigits: places,
          }).format(value as `${number}`),
        [code, number.replaceAll(',', ''), fraction.length] as const,
      );
    }

    /** "26.7%", "<0.1%" or ">100.0%" as shown in the interface language. */
    async function percent(page: Page, english: string): Promise<string> {
      if (language === 'en') return english;
      const match = /^([<>]?)([\d,]+\.\d)%$/.exec(english);
      if (!match) throw new Error(`Not a percentage: ${english}`);
      const [, sign = '', number = ''] = match;
      const formatted = await page.evaluate(
        (value) =>
          new Intl.NumberFormat('ar-u-nu-latn', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
            value / 100,
          ),
        Number(number.replaceAll(',', '')),
      );
      return sign + formatted;
    }

    async function count(page: Page, value: number): Promise<string> {
      return page.evaluate(
        ([lang, n]) => new Intl.NumberFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US').format(n),
        [language, value] as const,
      );
    }

    async function covered(page: Page, coveredCount: number, team: number) {
      return fill(t.employeesCovered, { covered: await count(page, coveredCount), team: await count(page, team) });
    }

    async function overBudget(page: Page, english: string, pct: string) {
      return fill(t.overBudget, { amount: await amount(page, english), percent: await percent(page, pct) });
    }

    async function expectMessage(input: Locator, message: string) {
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(input).toHaveAccessibleDescription(message);
    }

    async function expectNoMessage(input: Locator) {
      await expect(input).toHaveAttribute('aria-invalid', 'false');
    }

    async function expectPlanFiguresHidden(page: Page) {
      for (const id of ['total-cost', 'cost-per-employee', 'budget-used', 'remaining', 'employees-covered']) {
        await expect(figure(page, id)).toHaveText(t.noValue);
      }
    }

    async function expectBudgetFiguresHidden(page: Page) {
      for (const id of ['budget-used', 'remaining', 'employees-covered']) {
        await expect(figure(page, id)).toHaveText(t.noValue);
      }
      await expect(warning(page)).toHaveCount(0);
    }

    /** S-14 #4: no Arabic-Indic digit in any figure. */
    async function expectWesternDigits(page: Page) {
      const texts = await page.locator('.figure, [data-testid="over-budget-warning"]').allTextContents();
      for (const text of texts) expect(text).not.toMatch(ARABIC_INDIC);
    }

    async function checkScreen(page: Page) {
      await expectNoSeriousAxeViolations(page);
      await expectNoHorizontalScroll(page);
    }

    // ---------- S-1: total cost and cost per employee ----------

    test('S-1 #1, S-14 #1–#4: Plan E figures update as I type, with no button', async ({ page }) => {
      const errors = collectPageErrors(page);
      await typePlanE(page, { leave: false });
      await expect(courseCost(page, 1)).toHaveText(await amount(page, 'SAR 30,000.00'));
      await expect(courseCost(page, 2)).toHaveText(await amount(page, 'SAR 8,000.00'));
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 38,000.00'));
      await expect(figure(page, 'cost-per-employee')).toHaveText(await amount(page, 'SAR 1,520.00'));
      if (language === 'ar') await expect(figure(page, 'total-cost')).toContainText('ر.س');
      await expectWesternDigits(page);
      await checkScreen(page);
      expect(errors).toEqual([]);
    });

    test('S-1 #2: Course B learners 10 → 20 gives SAR 46,000.00 and SAR 1,840.00', async ({ page }) => {
      await typePlanE(page);
      await learners(page, 2).fill('20');
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 46,000.00'));
      await expect(figure(page, 'cost-per-employee')).toHaveText(await amount(page, 'SAR 1,840.00'));
    });

    test('S-1 #3: team of 3 and 1,000.00 × 1 gives SAR 1,000.00 and SAR 333.33', async ({ page }) => {
      await enter(teamSize(page), '3');
      await enter(cost(page, 1), '1000.00');
      await enter(learners(page, 1), '1');
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 1,000.00'));
      await expect(figure(page, 'cost-per-employee')).toHaveText(await amount(page, 'SAR 333.33'));
    });

    test('S-1 #4: KWD takes 3 decimal places; a 4th shows the message and "—"', async ({ page }) => {
      await currency(page).selectOption('KWD');
      await enter(teamSize(page), '1');
      await enter(learners(page, 1), '1');
      await enter(cost(page, 1, 'KWD'), '12.345');
      await expectNoMessage(cost(page, 1, 'KWD'));
      await expect(courseCost(page, 1)).toHaveText(await amount(page, 'KWD 12.345'));
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'KWD 12.345'));

      await enter(cost(page, 1, 'KWD'), '12.3456');
      await expectMessage(cost(page, 1, 'KWD'), fill(t.errorDecimals, { places: '3', currency: 'KWD' }));
      await expect(courseCost(page, 1)).toHaveText(t.noValue);
      await expectPlanFiguresHidden(page);
      await expect(page.getByText(t.resultsFixFields)).toBeVisible();
      await checkScreen(page);
    });

    test('S-1 #5: 0.01 × 1 for a team of 1 gives SAR 0.01 and SAR 0.01', async ({ page }) => {
      await enter(teamSize(page), '1');
      await enter(cost(page, 1), '0.01');
      await enter(learners(page, 1), '1');
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 0.01'));
      await expect(figure(page, 'cost-per-employee')).toHaveText(await amount(page, 'SAR 0.01'));
    });

    test('S-1 #6 (UI): 0.10 × 1 and 0.20 × 1 total exactly SAR 0.30', async ({ page }) => {
      await enter(teamSize(page), '1');
      await enter(cost(page, 1), '0.10');
      await enter(learners(page, 1), '1');
      await addCourse(page).click();
      await enter(cost(page, 2), '0.20');
      await enter(learners(page, 2), '1');
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 0.30'));
    });

    test('S-1 #8: an empty or invalid team size shows the message and "—"', async ({ page }) => {
      await typePlanE(page);
      const message = fill(t.errorTeamSize, { max: await count(page, 100_000) });
      for (const value of ['', '0', '100001', '2.5', 'abc']) {
        await enter(teamSize(page), value);
        await expectMessage(teamSize(page), message);
        await expectPlanFiguresHidden(page);
      }
      await checkScreen(page);
    });

    test('S-1 #9: cost 0, -5, 1,000,000.01 or "abc" shows the message; 1,000,000 is accepted', async ({ page }) => {
      await enter(teamSize(page), '1');
      await enter(learners(page, 1), '1');
      const message = fill(t.errorCost, { max: await count(page, 1_000_000) });
      for (const value of ['0', '-5', '1,000,000.01', 'abc']) {
        await enter(cost(page, 1), value);
        await expectMessage(cost(page, 1), message);
        await expectPlanFiguresHidden(page);
      }
      await enter(cost(page, 1), '1,000,000');
      await expectNoMessage(cost(page, 1));
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 1,000,000.00'));
    });

    test('S-1 #10: with team size 25, 26 learners shows the message; 25 is accepted', async ({ page }) => {
      await enter(teamSize(page), '25');
      await enter(learners(page, 1), '26');
      await expectMessage(learners(page, 1), fill(t.errorLearners, { max: '25' }));
      await enter(learners(page, 1), '25');
      await expectNoMessage(learners(page, 1));
    });

    test('A.3: with no valid team size, the learners message names 100,000 without "(the team size)"', async ({ page }) => {
      await enter(learners(page, 1), '200000');
      await expectMessage(learners(page, 1), fill(t.errorLearnersNoTeamSize, { max: await count(page, 100_000) }));
      await enter(teamSize(page), '25');
      await expectMessage(learners(page, 1), fill(t.errorLearners, { max: '25' }));
    });

    test('S-1 #11: lowering the team size to 20 flags Course A learners; 20 learners clears it', async ({ page }) => {
      await typePlanE(page);
      await teamSize(page).fill('20');
      await expectMessage(learners(page, 1), fill(t.errorLearners, { max: '20' }));
      await expectPlanFiguresHidden(page);
      await learners(page, 1).fill('20');
      await expectNoMessage(learners(page, 1));
      // 1,200 × 20 + 800 × 10 = 32,000; ÷ 20 = 1,600.
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 32,000.00'));
      await expect(figure(page, 'cost-per-employee')).toHaveText(await amount(page, 'SAR 1,600.00'));
    });

    test('S-1 #12: "١٢٠٠" shows "1,200" after leaving the field and is calculated as 1,200', async ({ page }) => {
      await enter(teamSize(page), '1');
      await enter(learners(page, 1), '1');
      await enter(cost(page, 1), '١٢٠٠');
      await expect(cost(page, 1)).toHaveValue('1,200');
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 1,200.00'));
    });

    test('S-1 #13: SAR → KWD keeps 12.50 and shows KWD figures; KWD → SAR flags 12.345 until corrected', async ({ page }) => {
      await enter(teamSize(page), '1');
      await enter(learners(page, 1), '1');
      await enter(cost(page, 1), '12.50');
      await currency(page).selectOption('KWD');
      await expect(cost(page, 1, 'KWD')).toHaveValue('12.50');
      await expect(courseCost(page, 1)).toHaveText(await amount(page, 'KWD 12.500'));
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'KWD 12.500'));

      await enter(cost(page, 1, 'KWD'), '12.345');
      await currency(page).selectOption('SAR');
      await expectMessage(cost(page, 1), fill(t.errorDecimals, { places: '2', currency: 'SAR' }));
      await expectPlanFiguresHidden(page);
      await cost(page, 1).fill('12.34');
      await expectNoMessage(cost(page, 1));
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 12.34'));
    });

    // ---------- S-2: add, edit and remove courses ----------

    test('S-2 #1, #4: a new plan has one empty course, and its remove control is disabled', async ({ page }) => {
      await expect(page.getByTestId('course-row')).toHaveCount(1);
      await expect(courseName(page, 1)).toHaveValue('');
      await expect(cost(page, 1)).toHaveValue('');
      await expect(learners(page, 1)).toHaveValue('');
      await expect(course(page, 1).getByRole('button')).toBeDisabled();
      await checkScreen(page);
    });

    test('S-2 #2: adding a course puts an empty row below and moves focus to its name', async ({ page }) => {
      await enter(courseName(page, 1), 'First');
      await addCourse(page).click();
      await expect(page.getByTestId('course-row')).toHaveCount(2);
      await expect(courseName(page, 2)).toHaveValue('');
      await expect(courseName(page, 2)).toBeFocused();
      await expect(courseName(page, 1)).toHaveValue('First');
    });

    test('S-2 #3: removing Course B from Plan E leaves SAR 30,000.00', async ({ page }) => {
      await typePlanE(page);
      await course(page, 2).getByRole('button').click();
      await expect(page.getByTestId('course-row')).toHaveCount(1);
      await expect(courseName(page, 1)).toHaveValue('Leadership Essentials');
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 30,000.00'));
      await expect(addCourse(page)).toBeFocused();
    });

    test('S-2 #6, #7: a course name of 100 characters is accepted, 101 or only spaces is not', async ({ page }) => {
      await enter(courseName(page, 1), 'x'.repeat(100));
      await expectNoMessage(courseName(page, 1));
      await enter(courseName(page, 1), 'x'.repeat(101));
      await expectMessage(courseName(page, 1), fill(t.errorCourseNameTooLong, { max: '100' }));
      await enter(courseName(page, 1), '   ');
      await expectMessage(courseName(page, 1), t.errorCourseNameRequired);
      await checkScreen(page);
    });

    test('S-2 #8: "<b>Excel</b>" and Arabic course names appear exactly as typed, as text', async ({ page }) => {
      const errors = collectPageErrors(page);
      await enter(courseName(page, 1), '<b>Excel</b>');
      await addCourse(page).click();
      await enter(courseName(page, 2), 'أساسيات القيادة');
      await expect(courseName(page, 1)).toHaveValue('<b>Excel</b>');
      await expect(courseName(page, 2)).toHaveValue('أساسيات القيادة');
      await expect(course(page, 1).getByRole('button')).toHaveAccessibleName(
        fill(t.removeNamedCourse, { number: '1', name: '<b>Excel</b>' }),
      );
      await expect(course(page, 2).getByRole('button')).toHaveAccessibleName(
        fill(t.removeNamedCourse, { number: '2', name: 'أساسيات القيادة' }),
      );
      await expect(page.locator('main b')).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    // ---------- S-3: budget used and remaining ----------

    test('S-3 #1: Plan E with budget 40,000 uses SAR 38,000.00 (95.0%) and leaves SAR 2,000.00', async ({ page }) => {
      await typePlanE(page);
      await budget(page).fill('40000');
      await expect(figure(page, 'budget-used')).toHaveText(
        fill(t.amountWithPercent, { amount: await amount(page, 'SAR 38,000.00'), percent: await percent(page, '95.0%') }),
      );
      await expect(figure(page, 'remaining')).toHaveText(await amount(page, 'SAR 2,000.00'));
      await expectWesternDigits(page);
    });

    test('S-3 #2, S-5 #2: Plan E with budget 38,000 uses 100.0%, leaves SAR 0.00, and shows no warning', async ({ page }) => {
      await typePlanE(page);
      await enter(budget(page), '38000');
      await expect(figure(page, 'budget-used')).toContainText(await percent(page, '100.0%'));
      await expect(figure(page, 'remaining')).toHaveText(await amount(page, 'SAR 0.00'));
      await expect(figure(page, 'employees-covered')).toHaveText(await covered(page, 25, 25));
      await expect(warning(page)).toHaveCount(0);
    });

    test('S-3 #3: budget 1,000,000,000 and total 0.01 shows "<0.1%" and SAR 999,999,999.99', async ({ page }) => {
      await enter(teamSize(page), '1');
      await enter(cost(page, 1), '0.01');
      await enter(learners(page, 1), '1');
      await enter(budget(page), '1,000,000,000');
      await expect(figure(page, 'budget-used')).toContainText(await percent(page, '<0.1%'));
      await expect(figure(page, 'remaining')).toHaveText(await amount(page, 'SAR 999,999,999.99'));
      await expectNoHorizontalScroll(page);
    });

    test('S-3 #4: budget 0, -1, 1,000,000,000.01 or "abc" shows the message; 1,000,000,000 is accepted', async ({ page }) => {
      await typePlanE(page);
      const message = fill(t.errorBudget, { max: await count(page, 1_000_000_000) });
      for (const value of ['0', '-1', '1000000000.01', 'abc']) {
        await enter(budget(page), value);
        await expectMessage(budget(page), message);
        await expectBudgetFiguresHidden(page);
        await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 38,000.00'));
      }
      await checkScreen(page);
      await enter(budget(page), '1000000000');
      await expectNoMessage(budget(page));
      await expect(budget(page)).toHaveValue('1,000,000,000');
      await expect(figure(page, 'remaining')).toHaveText(await amount(page, 'SAR 999,962,000.00'));
    });

    test('S-3 #5: with no budget, total and per-employee show; budget figures show "—"', async ({ page }) => {
      await typePlanE(page);
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 38,000.00'));
      await expect(figure(page, 'cost-per-employee')).toHaveText(await amount(page, 'SAR 1,520.00'));
      await expectBudgetFiguresHidden(page);
    });

    test('S-3 #6: a SAR budget of 40,000.555 shows "Use at most 2 decimal places for SAR."', async ({ page }) => {
      await typePlanE(page);
      await enter(budget(page), '40,000.555');
      await expectMessage(budget(page), fill(t.errorDecimals, { places: '2', currency: 'SAR' }));
      await expectBudgetFiguresHidden(page);
    });

    // ---------- S-4: employees covered ----------

    const coverage = [
      { id: 'S-4 #1', budgetValue: '30000', covered: 19 },
      { id: 'S-4 #2', budgetValue: '40000', covered: 25 },
      { id: 'S-4 #4', budgetValue: '1000', covered: 0 },
    ];
    for (const c of coverage) {
      test(`${c.id}: Plan E with budget ${c.budgetValue} covers ${c.covered} of 25 employees`, async ({ page }) => {
        await typePlanE(page);
        await enter(budget(page), c.budgetValue);
        await expect(figure(page, 'employees-covered')).toHaveText(await covered(page, c.covered, 25));
      });
    }

    test('S-4 #3: team of 3, 100.00 × 1, budget 66.66 covers 1 of 3 (from exact values)', async ({ page }) => {
      await enter(teamSize(page), '3');
      await enter(cost(page, 1), '100.00');
      await enter(learners(page, 1), '1');
      await enter(budget(page), '66.66');
      await expect(figure(page, 'employees-covered')).toHaveText(await covered(page, 1, 3));
    });

    // ---------- S-5: over-budget warning ----------

    test('S-5 #1, GR-4 #5: Plan E with budget 30,000 warns "Over budget by SAR 8,000.00 (26.7%)" with icon, text and colour', async ({
      page,
    }) => {
      await typePlanE(page);
      await enter(budget(page), '30000');
      await expect(warning(page)).toHaveText(await overBudget(page, 'SAR 8,000.00', '26.7%'));
      await expect(warning(page).locator('svg')).toHaveCount(1);
      const colour = await warning(page).evaluate((element) => getComputedStyle(element).color);
      const body = await page.evaluate(() => getComputedStyle(document.body).color);
      expect(colour).not.toBe(body);
      await expect(figure(page, 'budget-used')).toContainText(await percent(page, '126.7%'));
      await expectWesternDigits(page);
      await checkScreen(page);
    });

    test('S-5 #3: Plan E with budget 37,999.99 warns "Over budget by SAR 0.01 (<0.1%)" and uses ">100.0%"', async ({ page }) => {
      await typePlanE(page);
      await enter(budget(page), '37999.99');
      await expect(warning(page)).toHaveText(await overBudget(page, 'SAR 0.01', '<0.1%'));
      await expect(figure(page, 'budget-used')).toContainText(await percent(page, '>100.0%'));
      await expect(figure(page, 'employees-covered')).toHaveText(await covered(page, 24, 25));
    });

    test('S-5 #4: lowering Course B learners until within budget removes the warning at once', async ({ page }) => {
      await typePlanE(page);
      await enter(budget(page), '34000');
      await expect(warning(page)).toBeVisible();
      await learners(page, 2).fill('6');
      await expect(warning(page)).toBeVisible();
      await learners(page, 2).fill('5'); // 30,000 + 4,000 = 34,000: within budget
      await expect(warning(page)).toHaveCount(0);
    });

    test('S-5 #6: going over and back within budget is announced once each', async ({ page }) => {
      await typePlanE(page);
      const status = page.getByTestId('budget-announcement');
      await enter(budget(page), '30000');
      const over = await overBudget(page, 'SAR 8,000.00', '26.7%');
      await expect(status).toHaveText(over);
      // Still over budget, a different overspend: the announcement does not change.
      await learners(page, 2).fill('9');
      await page.waitForTimeout(1000);
      await expect(status).toHaveText(over);
      await enter(budget(page), '38000');
      await expect(status).toHaveText(t.withinBudgetAnnouncement);
    });

    // ---------- 50 courses at the largest values ----------

    test('S-1 #7, S-2 #5, S-4 #5, S-5 #5, GR-5 #1: 50 courses of 1,000,000 × 100,000 are exact, and fast on chromium-1280', async ({ page }) => {
      // Filling 150 fields takes over a minute in WebKit; the speed check itself is measured in the page.
      test.setTimeout(240_000);
      await enter(teamSize(page), '100,000');
      await enter(budget(page), '1,000,000,000');
      for (let n = 1; n <= 50; n += 1) {
        if (n > 1) await addCourse(page).click();
        await courseName(page, n).fill(`Course ${n}`);
        await cost(page, n).fill('1000000');
        await learners(page, n).fill('100000');
      }
      await expect(page.getByTestId('course-row')).toHaveCount(50);
      await expect(figure(page, 'total-cost')).toHaveText(await amount(page, 'SAR 5,000,000,000,000.00'));
      await expect(figure(page, 'cost-per-employee')).toHaveText(await amount(page, 'SAR 50,000,000.00'));
      await expect(figure(page, 'employees-covered')).toHaveText(await covered(page, 20, 100_000));
      await expect(warning(page)).toHaveText(await overBudget(page, 'SAR 4,999,000,000,000.00', '499,900.0%'));
      await expectWesternDigits(page);

      // S-2 #5: no 51st course.
      await expect(addCourse(page)).toBeDisabled();
      await expect(page.getByText(fill(t.errorTooManyCourses, { max: '50' }))).toBeVisible();

      // GR-2 #4: the largest amounts at 360 px wrap with no horizontal scroll.
      await expectNoHorizontalScroll(page);
      if ((page.viewportSize()?.width ?? 0) < 768) {
        // The summary bar holds the longest total and the marker without spilling, and the last field
        // still clears it when focused (WCAG 2.2 Focus Not Obscured).
        const bar = page.getByTestId('summary-bar');
        expect(await bar.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);
        await cost(page, 50).focus();
        await page.keyboard.press('Tab');
        await expect(learners(page, 50)).toBeFocused();
        const fieldBox = await learners(page, 50).boundingBox();
        const barBox = await bar.boundingBox();
        expect(fieldBox && barBox && fieldBox.y + fieldBox.height <= barBox.y).toBe(true);
      }

      // GR-5 #1: the timing runs on chromium-1280 only, one fixed reference browser, so the limit is
      // checked the same way every run; the figures above are checked in every project.
      if (test.info().project.name !== 'chromium-1280') {
        test.info().annotations.push({ type: 'GR-5 #1', description: 'speed measured on chromium-1280 only' });
        return;
      }

      // GR-5 #1: time from a change to every figure updated, measured inside the page.
      const elapsed = await page.evaluate(async () => {
        const inputs = document.querySelectorAll<HTMLInputElement>('[data-testid="course-row"] input');
        const input = inputs[inputs.length - 1];
        const total = document.querySelector('[data-testid="total-cost"]');
        if (!input || !total) throw new Error('editor not found');
        const before = total.textContent;
        // React tracks the value it set; the prototype's setter makes this a real user-like change.
        const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
        return new Promise<number>((resolve) => {
          const start = performance.now();
          const observer = new MutationObserver(() => {
            if (total.textContent !== before) {
              observer.disconnect();
              resolve(performance.now() - start);
            }
          });
          observer.observe(total, { subtree: true, childList: true, characterData: true });
          descriptor?.set?.call(input, '99999');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
      });
      console.log(`GR-5 #1: figures updated in ${elapsed.toFixed(1)} ms (limit ${UPDATE_LIMIT_MS} ms)`);
      expect(elapsed).toBeLessThan(UPDATE_LIMIT_MS);
    });

    // ---------- Found in manual testing ----------

    test('A.3, S-6 #6: the period is a start and an end date, shown as a range; an end before the start is refused', async ({
      page,
    }) => {
      const start = field(page, t.periodStartLabel);
      const end = field(page, t.periodEndLabel);
      const summary = page.getByTestId('period-summary');
      await expect(start).toHaveAttribute('type', 'date');
      await expect(summary).toHaveText(t.periodHint);

      await enterDate(start, '2027-01-01');
      await enterDate(end, '2027-03-31');
      await expectNoMessage(end);
      const range = await page.evaluate(
        (lang) =>
          new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          }).formatRange(new Date('2027-01-01T00:00:00Z'), new Date('2027-03-31T00:00:00Z')),
        language,
      );
      await expect(summary).toHaveText(range);
      expect(await summary.textContent()).not.toMatch(ARABIC_INDIC);

      await enterDate(end, '2026-12-31');
      await expectMessage(end, t.errorEndBeforeStart);
      await expect(summary).toHaveText(t.periodHint);
      await checkScreen(page);
      // Moving the start date back clears the end date's message at once.
      await start.fill('2026-12-01');
      await expectNoMessage(end);
    });

    test('Manual testing: cost per learner lines up with the other course fields when its label wraps', async ({ page }) => {
      if ((page.viewportSize()?.width ?? 0) < 768) {
        // Below 768 px the fields are stacked (GR-2 #2); there is no row to line up.
        return;
      }
      await addCourse(page).click();
      for (const n of [1, 2]) {
        const tops = await Promise.all(
          [courseName(page, n), cost(page, n), learners(page, n)].map(async (input) => (await input.boundingBox())?.y ?? NaN),
        );
        const [first = NaN, ...rest] = tops;
        for (const top of rest) expect(Math.abs(top - first)).toBeLessThanOrEqual(1);
      }
    });

    test('Manual testing, GR-2 #3: each course has a title and a compact 44 × 44 icon button to remove it', async ({ page }) => {
      await addCourse(page).click();
      const remove = course(page, 2).getByRole('button', { name: fill(t.removeCourse, { number: '2' }), exact: true });
      await expect(remove).toBeVisible();
      await expect(remove).toHaveText('');
      const box = await remove.boundingBox();
      expect(box && box.width >= 44 && box.height >= 44 && box.width <= 48).toBe(true);
      // The title sits inside its card, above the fields.
      const title = course(page, 2).locator('legend');
      const [titleBox, cardBox, nameBox] = await Promise.all([
        title.boundingBox(),
        course(page, 2).boundingBox(),
        courseName(page, 2).boundingBox(),
      ]);
      expect(titleBox && cardBox && nameBox && titleBox.y >= cardBox.y && titleBox.y < nameBox.y).toBe(true);
      await remove.click();
      await expect(page.getByTestId('course-row')).toHaveCount(1);
      await checkScreen(page);
    });

    test('Manual testing: the currency list names each currency and draws its own arrow', async ({ page }) => {
      const select = currency(page);
      expect(await select.evaluate((element) => getComputedStyle(element).appearance)).toBe('none');
      const arrow = await select.evaluate(
        (element) => getComputedStyle(element.parentElement ?? element, '::after').content,
      );
      expect(arrow).not.toBe('none');
      // The chevron points down in both languages (drawn from the right and bottom borders, then
      // rotated), and sits at the inline end: right in English, left in Arabic.
      const chevron = await select.evaluate((element) => {
        const wrapper = element.parentElement ?? element;
        const style = getComputedStyle(wrapper, '::after');
        const box = wrapper.getBoundingClientRect();
        return {
          right: style.borderRightWidth,
          bottom: style.borderBottomWidth,
          left: style.borderLeftWidth,
          top: style.borderTopWidth,
          nearRight: parseFloat(style.right) < box.width / 2,
        };
      });
      expect(chevron).toEqual({ right: '2px', bottom: '2px', left: '0px', top: '0px', nearRight: language === 'en' });
      const names = await page.evaluate(
        (lang) => new Intl.DisplayNames([lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB'], { type: 'currency' }).of('KWD') ?? '',
        language,
      );
      await expect(select.locator('option[value="KWD"]')).toHaveText(fill(t.currencyOption, { code: 'KWD', name: names }));
      await select.selectOption('KWD');
      await expect(cost(page, 1, 'KWD')).toBeVisible();
    });

    // ---------- Language and layout ----------

    test('S-13 #2: switching language while editing keeps every value', async ({ page }) => {
      await typePlanE(page);
      await enter(budget(page), '30000');
      await field(page, t.planNameLabel).fill('Sales onboarding');
      const other = MESSAGES[language === 'en' ? 'ar' : 'en'];
      await page.getByRole('button', { name: t.languageSwitch }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(other.newPlanHeading);
      await expect(page.getByLabel(other.planNameLabel, { exact: true })).toHaveValue('Sales onboarding');
      await expect(page.getByLabel(other.teamSizeLabel, { exact: true })).toHaveValue('25');
      await expect(page.getByLabel(fill(other.budgetLabel, { currency: 'SAR' }), { exact: true })).toHaveValue('30,000');
      await expect(page.getByTestId('course-row')).toHaveCount(2);
      await expect(page.getByTestId('over-budget-warning')).toBeVisible();
    });

    test('GR-2 #2: below 768 px, a summary bar keeps the total in view, never hides a focused field, and opens the results', async ({
      page,
    }) => {
      const width = page.viewportSize()?.width ?? 0;
      const bar = page.getByTestId('summary-bar');
      if (width >= 768) {
        await expect(bar).toBeHidden();
        return;
      }
      await typePlanE(page);
      await enter(budget(page), '30000');
      await expect(bar).toBeVisible();
      await expect(bar).toContainText(await amount(page, 'SAR 38,000.00'));
      await expect(bar).toContainText(t.overBudgetMarker);
      // More rows, so the last course sits at the bottom of a long page.
      for (let n = 3; n <= 5; n += 1) await addCourse(page).click();

      // WCAG 2.2 Focus Not Obscured: tab into the last course's fields; each stays clear of the bar.
      await courseName(page, 5).focus();
      for (const target of [cost(page, 5), learners(page, 5)]) {
        await page.keyboard.press('Tab');
        await expect(target).toBeFocused();
        const fieldBox = await target.boundingBox();
        const barBox = await bar.boundingBox();
        expect(fieldBox && barBox && fieldBox.y + fieldBox.height <= barBox.y).toBe(true);
      }
      await checkScreen(page);

      await bar.getByRole('button', { name: t.seeResults }).click();
      const results = page.getByRole('heading', { level: 2, name: t.resultsHeading });
      await expect(results).toBeFocused();
      await expect(results).toBeInViewport();
    });
  });
}

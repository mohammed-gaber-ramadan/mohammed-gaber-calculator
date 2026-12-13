// Slice 7: the whole app in Arabic or English (S-13, S-21), at every viewport.
import { expect, test, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';
import { englishLeaks, expectArabicScreen } from './helpers/language-checks';
import { amountIn } from './helpers/intl';
import { expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';

const LAYLA = { email: 'layla.manager@demo.example', password: 'Demo-Manager-2026' };
const OMAR = { email: 'omar.approver@demo.example', password: 'Demo-Approver-2026' };
const SALES = { id: 'sample-layla-submitted', name: 'Sales onboarding' }; // Plan E, budget 30,000
const RETURNED = { id: 'sample-layla-returned', name: 'Leadership programme' };
const DIGITAL = { id: 'sample-layla-resubmitted', name: 'Digital skills for HR' };
const KARIM_PLAN = { id: 'sample-karim-submitted', name: 'برنامج تطوير المشرفين' };

type Messages = typeof en;

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

async function signIn(page: Page, t: Messages, who: typeof LAYLA, start: string) {
  await page.getByLabel(t.emailLabel, { exact: true }).fill(who.email);
  await page.getByLabel(t.passwordLabel, { exact: true }).fill(who.password);
  await page.getByRole('button', { name: t.signInButton, exact: true }).click();
  await expect(heading(page)).toHaveText(start);
}

async function signOut(page: Page, t: Messages) {
  await page.getByRole('button', { name: t.signOut, exact: true }).click();
  await expect(heading(page)).toHaveText(t.signInHeading);
}

async function openPlan(page: Page, plan: { id: string; name: string }) {
  await page.goto(`/#/plans/${plan.id}`);
  await expect(heading(page)).toHaveText(plan.name);
}

async function checkArabic(page: Page) {
  await expectArabicScreen(page);
  await expectNoSeriousAxeViolations(page);
  await expectNoHorizontalScroll(page);
}

test('S-13 #1 check: the English-text check finds English interface text on an English screen', async ({ page }) => {
  await page.goto('/#/sign-in');
  await expect(heading(page)).toHaveText(en.signInHeading);
  expect(await englishLeaks(page)).toEqual(expect.arrayContaining([en.signInHeading, en.demoCredentialsHeading]));
});

test.describe('L&D Manager in Arabic (S-13)', () => {
  test.use({ locale: 'ar-EG' });

  test('S-13 #1, S-14 #4: the list, editor, plan views, statuses, history, dates and guide are all in Arabic, right to left', async ({
    page,
  }) => {
    // Many screens, each with axe: slow on WebKit.
    test.slow();
    await page.goto('/#/sign-in');
    await checkArabic(page);
    await signIn(page, ar, LAYLA, ar.myPlansHeading);
    await expect(page.getByTestId('plan-status').first()).toBeVisible();
    await checkArabic(page);

    await page.goto('/#/plans/new');
    await expect(heading(page)).toHaveText(ar.newPlanHeading);
    // Leave a field with a bad value, so a field message shows too.
    await page.getByLabel(ar.teamSizeLabel, { exact: true }).fill('0');
    await page.getByLabel(ar.teamSizeLabel, { exact: true }).blur();
    await expect(page.getByText(ar.errorTeamSize.replace('{max}', '100,000'))).toBeVisible();
    await checkArabic(page);

    // A returned plan: banner with the reason, history with dates, editable fields. Leaving the changed
    // editor asks first (S-6 #7), so that prompt is checked in Arabic too.
    await page.goto(`/#/plans/${RETURNED.id}`);
    await expect(page.getByRole('dialog', { name: ar.leaveConfirm })).toBeVisible();
    await checkArabic(page);
    await page.getByRole('dialog').getByRole('button', { name: ar.leave, exact: true }).click();
    await expect(heading(page)).toHaveText(RETURNED.name);
    await expect(page.getByTestId('returned-banner')).toBeVisible();
    await expect(page.getByTestId('history-entry').first()).toBeVisible();
    await checkArabic(page);
    // Dates in the history use Arabic month names and Western digits.
    const time = await page.getByTestId('history-entry').first().locator('bdi').last().innerText();
    expect(time).not.toMatch(/[A-Za-z]/);
    expect(time).toMatch(/[0-9]/);

    // A submitted plan, read-only.
    await openPlan(page, SALES);
    await expect(page.getByTestId('plan-status')).toHaveText(ar.statusSubmitted);
    await checkArabic(page);

    await page.getByRole('button', { name: ar.howToUse, exact: true }).click();
    await expect(page.getByTestId('guide-dialog')).toBeVisible();
    await checkArabic(page);
  });

  test('S-13 #5, #6: the back arrow is mirrored; amounts read left to right; English names keep their own direction', async ({
    page,
  }) => {
    await page.goto('/#/sign-in');
    await signIn(page, ar, LAYLA, ar.myPlansHeading);
    await openPlan(page, SALES);

    const arrow = page.getByRole('link', { name: ar.backToMyPlans }).locator('svg');
    expect(await arrow.evaluate((element) => getComputedStyle(element).transform)).toBe('matrix(-1, 0, 0, 1, 0, 0)');

    // The total keeps its digits in left-to-right order: "38,000.00", not reversed.
    const total = page.getByTestId('total-cost');
    await expect(total).toHaveText(await amountIn(page, 'ar', 'SAR 38,000.00'));
    await expect(total).toContainText('38,000.00');

    // English plan and course names inside the Arabic page are shown left to right.
    const name = heading(page).locator('bdi');
    expect(await name.evaluate((element) => getComputedStyle(element).direction)).toBe('ltr');
    const course = page.getByTestId('view-course').first().getByRole('heading');
    await expect(course).toHaveText('Leadership Essentials');
    expect(await course.evaluate((element) => getComputedStyle(element).direction)).toBe('ltr');
  });

  test('S-13 #3: Arabic stays after a reload, a sign-out and signing in again', async ({ page, browser }) => {
    // Start from an English browser, so only the saved choice can keep Arabic.
    const context = await browser.newContext({ locale: 'en-US', viewport: page.viewportSize() });
    const tab = await context.newPage();
    await tab.goto('/#/sign-in');
    await expect(heading(tab)).toHaveText(en.signInHeading);
    await signIn(tab, en, LAYLA, en.myPlansHeading);
    await tab.getByRole('button', { name: en.languageSwitch }).click();
    await expect(heading(tab)).toHaveText(ar.myPlansHeading);

    await tab.reload();
    await expect(heading(tab)).toHaveText(ar.myPlansHeading);
    await expect(tab.locator('html')).toHaveAttribute('dir', 'rtl');

    await signOut(tab, ar);
    await expect(tab.locator('html')).toHaveAttribute('lang', 'ar');
    await signIn(tab, ar, LAYLA, ar.myPlansHeading);
    await expect(tab.locator('html')).toHaveAttribute('dir', 'rtl');
    await context.close();
  });
});

test.describe('English interface (S-13 #6)', () => {
  test('S-13 #6: an Arabic plan and course name in the English interface is shown right to left', async ({ page }) => {
    await page.goto('/#/sign-in');
    await signIn(page, en, OMAR, en.awaitingDecisionHeading);
    const link = page.getByRole('link', { name: KARIM_PLAN.name });
    expect(await link.evaluate((element) => getComputedStyle(element).direction)).toBe('rtl');

    await openPlan(page, KARIM_PLAN);
    const course = page.getByTestId('view-course').first().getByRole('heading');
    await expect(course).toHaveText('مهارات الإشراف الفعّال');
    expect(await course.evaluate((element) => getComputedStyle(element).direction)).toBe('rtl');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });
});

test.describe('Finance/HR Approver in Arabic (S-21)', () => {
  test.use({ locale: 'ar-EG' });

  test('S-21 #1: the lists, plan view, history, return panel and messages are all in Arabic, right to left', async ({ page }) => {
    test.slow();
    await page.goto('/#/sign-in');
    await signIn(page, ar, OMAR, ar.awaitingDecisionHeading);
    await expect(page.getByTestId('approval-row').first()).toBeVisible();
    await checkArabic(page);

    await page.getByRole('link', { name: ar.decidedHeading }).click();
    await expect(page.getByTestId('approval-row').first()).toBeVisible();
    await checkArabic(page);

    await openPlan(page, SALES);
    await expect(page.getByTestId('over-budget-warning')).toBeVisible();
    await expect(page.getByTestId('history-entry').first()).toBeVisible();
    await checkArabic(page);

    await page.getByRole('button', { name: ar.returnPlan, exact: true }).click();
    await expect(page.getByLabel(ar.returnReasonLabel, { exact: true })).toBeVisible();
    await checkArabic(page);
    await page.getByRole('button', { name: ar.cancel, exact: true }).click();

    // A message after a decision.
    await openPlan(page, DIGITAL);
    await page.getByRole('button', { name: ar.approve, exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: ar.approve, exact: true }).click();
    await expect(page.getByTestId('plan-status-message')).toHaveText(ar.planApproved);
    await checkArabic(page);
  });
});

test.describe('Arabic return reason in the English interface (S-21 #2)', () => {
  test('S-21 #2: a reason typed in Arabic is shown to the manager in English exactly as written, right to left', async ({
    page,
  }) => {
    const reason = 'يرجى تقليل عدد المتعلمين في دورة القيادة إلى 15، ثم إعادة الإرسال.';
    await page.goto('/#/sign-in');
    await signIn(page, en, OMAR, en.awaitingDecisionHeading);
    await openPlan(page, SALES);
    await page.getByRole('button', { name: en.returnPlan, exact: true }).click();
    await page.getByLabel(en.returnReasonLabel, { exact: true }).fill(reason);
    await page.getByRole('button', { name: en.confirmReturn, exact: true }).click();
    await expect(page.getByTestId('plan-status-message')).toHaveText(en.planReturned);
    await signOut(page, en);

    await signIn(page, en, LAYLA, en.myPlansHeading);
    await openPlan(page, SALES);
    const shown = page.getByTestId('return-reason');
    await expect(shown).toHaveText(reason);
    expect(await shown.evaluate((element) => getComputedStyle(element).direction)).toBe('rtl');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });
});

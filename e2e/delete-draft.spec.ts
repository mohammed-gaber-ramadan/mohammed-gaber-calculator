// Slice 7: delete a draft (S-8), in English and Arabic, at every viewport.
import { expect, test, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';
import { expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';

const MESSAGES = { en, ar } as const;
const LOCALES = { en: 'en-US', ar: 'ar-EG' } as const;
const LAYLA = { email: 'layla.manager@demo.example', password: 'Demo-Manager-2026' };
const DRAFT = { id: 'sample-layla-draft', name: 'Customer service refresh' };
const SUBMITTED = { id: 'sample-layla-submitted', name: 'Sales onboarding' };
const NOT_DRAFTS = [
  SUBMITTED,
  { id: 'sample-layla-approved', name: 'Finance team upskilling' },
  { id: 'sample-layla-returned', name: 'Leadership programme' },
];

for (const language of ['en', 'ar'] as const) {
  const t = MESSAGES[language];

  test.describe(`delete a draft, ${language}`, () => {
    test.use({ locale: LOCALES[language] });

    const heading = (page: Page) => page.getByRole('heading', { level: 1 });
    const deleteButton = (page: Page) => page.getByRole('button', { name: t.deleteDraft, exact: true });
    const confirm = (page: Page) => page.getByRole('dialog', { name: t.deleteDraftConfirm });

    async function signIn(page: Page) {
      await page.goto('/#/sign-in');
      await page.getByLabel(t.emailLabel, { exact: true }).fill(LAYLA.email);
      await page.getByLabel(t.passwordLabel, { exact: true }).fill(LAYLA.password);
      await page.getByRole('button', { name: t.signInButton, exact: true }).click();
      await expect(heading(page)).toHaveText(t.myPlansHeading);
    }

    async function openPlan(page: Page, plan: { id: string; name: string }) {
      await page.goto(`/#/plans/${plan.id}`);
      await expect(heading(page)).toHaveText(plan.name);
    }

    test('S-8 #1: delete asks first; Cancel keeps the draft; confirming removes it and says "Draft deleted"', async ({ page }) => {
      await signIn(page);
      await openPlan(page, DRAFT);

      await deleteButton(page).click();
      await expect(confirm(page)).toBeVisible();
      await expectNoSeriousAxeViolations(page);
      await expectNoHorizontalScroll(page);
      await confirm(page).getByRole('button', { name: t.cancel, exact: true }).click();
      await expect(confirm(page)).toBeHidden();
      await expect(deleteButton(page)).toBeFocused();
      await expect(heading(page)).toHaveText(DRAFT.name);

      // Unsaved changes go with the draft: no leave prompt after a confirmed delete.
      await page.getByLabel(t.planNameLabel, { exact: true }).fill('Customer service refresh, edited');
      await deleteButton(page).click();
      await confirm(page).getByRole('button', { name: t.deleteConfirm, exact: true }).click();

      await expect(heading(page)).toHaveText(t.myPlansHeading);
      await expect(page.getByRole('dialog', { name: t.leaveConfirm })).toHaveCount(0);
      await expect(page.getByTestId('list-status-message')).toHaveText(t.draftDeleted);
      // GR-4 #2: focus is not dropped on the page; it lands on the list's heading, just above the message.
      await expect(heading(page)).toBeFocused();
      await expect(page.getByRole('link', { name: DRAFT.name })).toHaveCount(0);
      expect(await page.evaluate((key) => localStorage.getItem(key), `tbc.plan.${DRAFT.id}`)).toBeNull();
      await expectNoSeriousAxeViolations(page);
      await expectNoHorizontalScroll(page);
    });

    test('S-8 #2: Submitted, Approved and Returned plans show no delete control, in the plan or the list', async ({ page }) => {
      await signIn(page);
      await expect(page.getByRole('link', { name: SUBMITTED.name })).toBeVisible();
      await expect(deleteButton(page)).toHaveCount(0);
      for (const plan of NOT_DRAFTS) {
        await openPlan(page, plan);
        await expect(deleteButton(page)).toHaveCount(0);
      }
    });

    test('S-8, A.4 #1: deleting a draft changed elsewhere after it was opened is refused, with Reload', async ({ page }) => {
      await signIn(page);
      await openPlan(page, DRAFT);
      // Another tab saves the draft: its stored version moves on.
      await page.evaluate((key) => {
        const plan = JSON.parse(localStorage.getItem(key) ?? 'null') as { version: number };
        localStorage.setItem(key, JSON.stringify({ ...plan, version: plan.version + 1 }));
      }, `tbc.plan.${DRAFT.id}`);
      await deleteButton(page).click();
      await confirm(page).getByRole('button', { name: t.deleteConfirm, exact: true }).click();
      await expect(page.getByTestId('plan-error-message')).toContainText(t.deleteConflict);
      await expect(page.getByTestId('plan-error-message').getByRole('button', { name: t.reload })).toBeVisible();
      await expect(heading(page)).toHaveText(DRAFT.name);
      expect(await page.evaluate((key) => localStorage.getItem(key), `tbc.plan.${DRAFT.id}`)).not.toBeNull();
    });

    test('S-8 #3: a deleted draft\'s address shows "Plan not found"', async ({ page }) => {
      await signIn(page);
      await openPlan(page, DRAFT);
      await deleteButton(page).click();
      await confirm(page).getByRole('button', { name: t.deleteConfirm, exact: true }).click();
      await expect(heading(page)).toHaveText(t.myPlansHeading);

      await page.goto(`/#/plans/${DRAFT.id}`);
      await expect(page.getByText(t.planNotFound)).toBeVisible();
      await expect(page.getByText(DRAFT.name)).toHaveCount(0);
    });
  });
}

// Slice 7: the "How to use" guide for each role (GR-1), in English and Arabic, at every viewport.
import { expect, test, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';
import { fill } from './helpers/intl';
import { expectArabicScreen } from './helpers/language-checks';
import { expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';

const MESSAGES = { en, ar } as const;
const LOCALES = { en: 'en-US', ar: 'ar-EG' } as const;
const LAYLA = { email: 'layla.manager@demo.example', password: 'Demo-Manager-2026', start: 'myPlansHeading' } as const;
const OMAR = { email: 'omar.approver@demo.example', password: 'Demo-Approver-2026', start: 'awaitingDecisionHeading' } as const;

for (const language of ['en', 'ar'] as const) {
  const t = MESSAGES[language];

  test.describe(`how-to guide, ${language}`, () => {
    test.use({ locale: LOCALES[language] });

    const guideButton = (page: Page) => page.getByRole('button', { name: t.howToUse, exact: true });
    const guide = (page: Page) => page.getByTestId('guide-dialog');

    async function signIn(page: Page, who: typeof LAYLA | typeof OMAR) {
      await page.goto('/#/sign-in');
      await page.getByLabel(t.emailLabel, { exact: true }).fill(who.email);
      await page.getByLabel(t.passwordLabel, { exact: true }).fill(who.password);
      await page.getByRole('button', { name: t.signInButton, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t[who.start]);
    }

    async function expectGuide(page: Page, heading: string, steps: string[], tip: string) {
      const dialog = page.getByRole('dialog', { name: heading });
      await expect(dialog).toBeVisible();
      const items = dialog.getByRole('listitem');
      // GR-1 #1, #2: 3 to 5 steps.
      expect(await items.count()).toBeGreaterThanOrEqual(3);
      expect(await items.count()).toBeLessThanOrEqual(5);
      await expect(items).toHaveText(steps);
      await expect(dialog).toContainText(tip);
      await expectNoSeriousAxeViolations(page);
      await expectNoHorizontalScroll(page);
      // GR-1 #3: the guide is in the interface language.
      if (language === 'ar') await expectArabicScreen(page);
      else await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    }

    test('GR-1: the "How to use" control is shown only when signed in', async ({ page }) => {
      await page.goto('/#/sign-in');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.signInHeading);
      await expect(guideButton(page)).toHaveCount(0);
    });

    test('GR-1 #1, #3: the L&D Manager opens a 5-step guide for building, saving, submitting and handling a return', async ({
      page,
    }) => {
      await signIn(page, LAYLA);
      await guideButton(page).click();
      await expectGuide(
        page,
        t.guideManagerHeading,
        [t.guideManagerStep1, t.guideManagerStep2, t.guideManagerStep3, t.guideManagerStep4, t.guideManagerStep5],
        t.guideManagerTip,
      );
    });

    test('GR-1 #2, #3: the Approver opens a 5-step guide for finding, reviewing, approving and returning plans', async ({
      page,
    }) => {
      await signIn(page, OMAR);
      await guideButton(page).click();
      await expectGuide(
        page,
        t.guideApproverHeading,
        [
          t.guideApproverStep1,
          t.guideApproverStep2,
          t.guideApproverStep3,
          fill(t.guideApproverStep4, { min: '10', max: '500' }),
          t.guideApproverStep5,
        ],
        t.guideApproverTip,
      );
    });

    test('GR-1 #4: Esc and the close control both close the guide and return focus to "How to use"', async ({ page }) => {
      await signIn(page, LAYLA);

      await guideButton(page).click();
      await expect(guide(page)).toBeVisible();
      // GR-4 #3: focus moves into the dialog.
      await expect(guide(page).getByRole('button', { name: t.close })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(guide(page)).toBeHidden();
      await expect(guideButton(page)).toBeFocused();

      await guideButton(page).click();
      await guide(page).getByRole('button', { name: t.close }).click();
      await expect(guide(page)).toBeHidden();
      await expect(guideButton(page)).toBeFocused();
    });

    test('GR-1 #5: opening and closing the guide keeps unsaved plan changes, with no leave prompt', async ({ page }) => {
      await signIn(page, LAYLA);
      await page.goto('/#/plans/new');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.newPlanHeading);
      await page.getByLabel(t.planNameLabel, { exact: true }).fill('Sales onboarding');
      await page.getByLabel(t.teamSizeLabel, { exact: true }).fill('25');
      await page.getByLabel(t.courseNameLabel, { exact: true }).fill('Leadership Essentials');

      await guideButton(page).click();
      await expect(guide(page)).toBeVisible();
      await expect(page.getByRole('dialog', { name: t.leaveConfirm })).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(guide(page)).toBeHidden();

      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.newPlanHeading);
      await expect(page.getByLabel(t.planNameLabel, { exact: true })).toHaveValue('Sales onboarding');
      await expect(page.getByLabel(t.teamSizeLabel, { exact: true })).toHaveValue('25');
      await expect(page.getByLabel(t.courseNameLabel, { exact: true })).toHaveValue('Leadership Essentials');
    });
  });
}

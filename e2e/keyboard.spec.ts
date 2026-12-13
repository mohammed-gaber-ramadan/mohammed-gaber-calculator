// Slice 8, GR-4 #2: every action in the criterion done with the keyboard only, in English and Arabic.
// `tabTo` presses Tab (never clicks or calls focus()) until the control has focus, so each step proves the
// control is reachable in the tab order; Enter or typing then operates it. Each step also checks that the
// focused control shows a visible focus indicator.
// Runs in chromium-1280 only: the journey is long, and the other projects already cover these screens.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';

const LAYLA = { email: 'layla.manager@demo.example', password: 'Demo-Manager-2026' };
const OMAR = { email: 'omar.approver@demo.example', password: 'Demo-Approver-2026' };
const RETURNED = 'Leadership programme'; // sample-layla-returned
const SALES = 'Sales onboarding'; // sample-layla-submitted
const KARIM = 'برنامج تطوير المشرفين'; // sample-karim-submitted

type Messages = typeof en;

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** Presses Tab until `target` has focus, then checks the focus is visible. */
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let presses = 0; presses < 80; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      const visible = await target.evaluate((element) => {
        const style = getComputedStyle(element);
        return element.matches(':focus-visible') && (style.outlineStyle !== 'none' || style.boxShadow !== 'none');
      });
      expect(visible, 'focus is visible').toBe(true);
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached ${target.toString()}`);
}

async function press(page: Page, target: Locator, key = 'Enter') {
  await tabTo(page, target);
  await page.keyboard.press(key);
}

async function type(page: Page, target: Locator, text: string) {
  await tabTo(page, target);
  await page.keyboard.type(text);
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function signIn(page: Page, t: Messages, who: typeof LAYLA, start: string) {
  await type(page, page.getByLabel(t.emailLabel, { exact: true }), who.email);
  await type(page, page.getByLabel(t.passwordLabel, { exact: true }), who.password);
  await press(page, button(page, t.signInButton));
  await expect(heading(page)).toHaveText(start);
}

for (const [language, t, other, locale] of [
  ['English', en, ar, 'en-US'],
  ['Arabic', ar, en, 'ar-EG'],
] as const) {
  test.describe(`${language} keyboard`, () => {
    test.use({ locale });
    test.beforeEach(() => {
      test.skip(test.info().project.name !== 'chromium-1280', 'chromium-1280 only');
    });

    test(`GR-4 #2: in ${language}, with only a keyboard, sign in, build, save, delete, submit, open the guide, switch language, approve, return and sign out`, async ({
      page,
    }) => {
      test.slow();
      await page.goto('/#/sign-in');
      await expect(heading(page)).toHaveText(t.signInHeading);

      // L&D Manager: sign in.
      await signIn(page, t, LAYLA, t.myPlansHeading);

      // Build and save a draft.
      await press(page, page.getByRole('link', { name: t.newPlanHeading, exact: true }));
      await expect(heading(page)).toHaveText(t.newPlanHeading);
      await type(page, page.getByLabel(t.planNameLabel, { exact: true }), 'Keyboard plan');
      await type(page, page.getByLabel(t.teamSizeLabel, { exact: true }), '25');
      await press(page, button(page, t.saveDraft));
      await expect(page.getByText(t.draftSaved, { exact: true })).toBeVisible();

      // Delete it, confirming in the dialog.
      await press(page, button(page, t.deleteDraft));
      const deleteDialog = page.getByRole('dialog', { name: t.deleteDraftConfirm });
      await expect(deleteDialog).toBeVisible();
      await press(page, deleteDialog.getByRole('button', { name: t.deleteConfirm, exact: true }));
      await expect(page.getByText(t.draftDeleted, { exact: true })).toBeVisible();
      await expect(heading(page)).toHaveText(t.myPlansHeading);

      // Open the returned plan from the list and resubmit it. It is over budget, so confirm in the dialog.
      await press(page, page.getByRole('link', { name: RETURNED }));
      await expect(heading(page)).toHaveText(RETURNED);
      await press(page, button(page, t.resubmitForApproval));
      const overBudget = page.getByRole('dialog');
      await expect(overBudget).toBeVisible();
      await press(page, overBudget.getByRole('button', { name: t.submitAnyway, exact: true }));
      await expect(page.getByText(t.planSubmitted, { exact: true })).toBeVisible();

      // Open and close the guide; focus returns to "How to use".
      const howToUse = button(page, t.howToUse);
      await press(page, howToUse);
      await expect(page.getByTestId('guide-dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('guide-dialog')).toBeHidden();
      await expect(howToUse).toBeFocused();

      // Switch language and back.
      await press(page, button(page, t.languageSwitch));
      await expect(button(page, other.languageSwitch)).toBeVisible();
      await press(page, button(page, other.languageSwitch));
      await expect(button(page, t.languageSwitch)).toBeVisible();

      // Sign out.
      await press(page, button(page, t.signOut));
      await expect(heading(page)).toHaveText(t.signInHeading);

      // Approver: return one plan with a reason, approve another.
      await signIn(page, t, OMAR, t.awaitingDecisionHeading);
      await press(page, page.getByRole('link', { name: SALES }));
      await expect(heading(page)).toHaveText(SALES);
      await press(page, button(page, t.returnPlan));
      await type(page, page.getByLabel(t.returnReasonLabel, { exact: true }), 'Reduce Course A learners to 15');
      await press(page, button(page, t.confirmReturn));
      await expect(page.getByText(t.planReturned, { exact: true })).toBeVisible();

      await press(page, page.getByRole('link', { name: t.backToDecided }));
      await expect(heading(page)).toHaveText(t.decidedHeading);
      await press(page, page.getByRole('link', { name: t.awaitingDecisionHeading, exact: true }));
      await expect(heading(page)).toHaveText(t.awaitingDecisionHeading);
      await press(page, page.getByRole('link', { name: KARIM }));
      await expect(heading(page)).toHaveText(KARIM);
      await press(page, button(page, t.approve));
      const approveDialog = page.getByRole('dialog', { name: t.approveConfirm });
      await expect(approveDialog).toBeVisible();
      await press(page, approveDialog.getByRole('button', { name: t.approve, exact: true }));
      await expect(page.getByText(t.planApproved, { exact: true })).toBeVisible();

      await press(page, button(page, t.signOut));
      await expect(heading(page)).toHaveText(t.signInHeading);
    });
  });
}

// Slice 8: layout at the widths the other projects don't cover.
// GR-2 #1: 768 px (the 360 and 1280 px projects cover the other two widths).
// GR-4 #6: 200% browser zoom at 1280 px. Zooming a 1280 x 800 window to 200% leaves a CSS viewport of
// 640 x 400, so that viewport stands in for the zoom. A real browser zoom is not driven here.
// Runs in chromium-1280 only: it sets its own viewport sizes, so the other projects would repeat it.
import { expect, test, type Page } from '@playwright/test';
import { ar } from '../src/ui/i18n/ar';
import { en } from '../src/ui/i18n/en';
import { expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';

const LAYLA = { email: 'layla.manager@demo.example', password: 'Demo-Manager-2026' };
const OMAR = { email: 'omar.approver@demo.example', password: 'Demo-Approver-2026' };
const SALES = { id: 'sample-layla-submitted', name: 'Sales onboarding' }; // Plan E, budget 30,000, over budget
const DRAFT = 'sample-layla-draft';
const RETURNED = 'sample-layla-returned';

type Messages = typeof en;
type Check = (page: Page, screen: string) => Promise<void>;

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

/** Visits every screen and dialog for both roles, running `check` on each. */
async function visitEveryScreen(page: Page, t: Messages, check: Check) {
  await page.goto('/#/sign-in');
  await expect(heading(page)).toHaveText(t.signInHeading);
  await check(page, 'sign-in');

  await signIn(page, t, LAYLA, t.myPlansHeading);
  await expect(page.getByTestId('plan-status').first()).toBeVisible();
  await check(page, 'my plans');

  await page.goto('/#/plans/new');
  await expect(heading(page)).toHaveText(t.newPlanHeading);
  await check(page, 'new plan');

  await page.goto(`/#/plans/${DRAFT}`);
  await expect(page.getByTestId('total-cost')).toBeVisible();
  await check(page, 'draft in the editor');

  await page.goto(`/#/plans/${RETURNED}`);
  await expect(page.getByTestId('returned-banner')).toBeVisible();
  await check(page, 'returned plan in the editor');

  await page.goto(`/#/plans/${SALES.id}`);
  await expect(heading(page)).toHaveText(SALES.name);
  await check(page, 'read-only plan');

  await page.getByRole('button', { name: t.howToUse, exact: true }).click();
  await expect(page.getByTestId('guide-dialog')).toBeVisible();
  await check(page, 'guide dialog');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('guide-dialog')).toBeHidden();

  await signOut(page, t);
  await signIn(page, t, OMAR, t.awaitingDecisionHeading);
  await check(page, 'awaiting decision');

  await page.goto('/#/approvals/decided');
  await expect(heading(page)).toHaveText(t.decidedHeading);
  await check(page, 'decided');

  await page.goto(`/#/plans/${SALES.id}`);
  await expect(heading(page)).toHaveText(SALES.name);
  await check(page, 'approver plan review');

  await page.getByRole('button', { name: t.returnPlan, exact: true }).click();
  await expect(page.getByLabel(t.returnReasonLabel, { exact: true })).toBeVisible();
  await check(page, 'return panel');
  // Approve is hidden while the return panel is open; cancel it first.
  await page.getByRole('button', { name: t.cancel, exact: true }).click();

  await page.getByRole('button', { name: t.approve, exact: true }).click();
  await expect(page.getByRole('dialog', { name: t.approveConfirm })).toBeVisible();
  await check(page, 'approve dialog');
}

/** No sideways scrolling, and the header controls and page heading are on screen, not cut off. */
async function expectReflowed(page: Page, t: Messages) {
  await expectNoHorizontalScroll(page);
  const width = page.viewportSize()?.width ?? 0;
  expect(width).toBeGreaterThan(0);
  for (const locator of [heading(page), page.getByRole('button', { name: t.howToUse, exact: true })]) {
    if ((await locator.count()) === 0) continue;
    const box = await locator.first().boundingBox();
    if (box === null) throw new Error('element has no box');
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
  }
}

/** GR-2 #3: every visible control is at least 44 x 44 px. Returns the ones that are not. */
async function smallControls(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const controls = document.querySelectorAll<HTMLElement>(
      'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], summary',
    );
    const small: string[] = [];
    for (const control of controls) {
      const box = control.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue; // not rendered
      if (box.width < 43.5 || box.height < 43.5) {
        const name = (control.getAttribute('aria-label') ?? control.textContent).trim();
        small.push(`${control.tagName.toLowerCase()} "${name.slice(0, 40)}" ${Math.round(box.width)}x${Math.round(box.height)}`);
      }
    }
    return small;
  });
}

for (const [language, t, locale] of [
  ['English', en, 'en-US'],
  ['Arabic', ar, 'ar-EG'],
] as const) {
  test.describe(`${language} layout`, () => {
    test.use({ locale });
    test.beforeEach(() => {
      test.skip(test.info().project.name !== 'chromium-1280', 'chromium-1280 only');
    });

    test(`GR-2 #1, GR-4 #1: at 768 px every screen and dialog in ${language} is axe-clean and does not scroll sideways`, async ({
      page,
    }) => {
      test.slow();
      await page.setViewportSize({ width: 768, height: 1024 });
      await visitEveryScreen(page, t, async (current, screen) => {
        await test.step(screen, async () => {
          await expectNoHorizontalScroll(current);
          await expectNoSeriousAxeViolations(current);
        });
      });
    });

    test(`GR-2 #3: on a 360 px touch screen every control on every screen in ${language} is at least 44 x 44 px`, async ({
      browser,
    }) => {
      test.slow();
      const context = await browser.newContext({ locale, hasTouch: true, viewport: { width: 360, height: 800 } });
      const page = await context.newPage();
      await visitEveryScreen(page, t, async (current, screen) => {
        await test.step(screen, async () => {
          expect(await smallControls(current), `controls under 44 x 44 px on ${screen}`).toEqual([]);
        });
      });
      await context.close();
    });

    test(`GR-4 #6: at 200% zoom of 1280 px (a 640 x 400 viewport) every screen in ${language} reflows with no sideways scrolling`, async ({
      page,
    }) => {
      test.slow();
      await page.setViewportSize({ width: 640, height: 400 });
      await visitEveryScreen(page, t, async (current, screen) => {
        await test.step(screen, async () => {
          await expectReflowed(current, t);
        });
      });
    });
  });
}

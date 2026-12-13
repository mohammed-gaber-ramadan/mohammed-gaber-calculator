import { expect, test } from '@playwright/test';
import { collectPageErrors, expectNoHorizontalScroll, expectNoSeriousAxeViolations } from './helpers/page-checks';

test.describe('app shell, English', () => {
  test('A.6 #1, S-13 #4: a non-Arabic browser starts in English; the page is left to right, axe-clean and does not scroll sideways', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expectNoSeriousAxeViolations(page);
    await expectNoHorizontalScroll(page);
    expect(errors).toEqual([]);
  });

  test('A.6 #1, #2: switching to Arabic mirrors the page and survives a reload', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/');

    await page.getByRole('button', { name: 'العربية' }).click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { level: 1, name: 'تسجيل الدخول' })).toBeVisible();
    await expectNoSeriousAxeViolations(page);
    await expectNoHorizontalScroll(page);

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('button', { name: 'English' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('GR-2 #3 groundwork: the language switch is at least 44 x 44 px', async ({ page }) => {
    await page.goto('/');
    const box = await page.getByRole('button', { name: 'العربية' }).boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });
});

test.describe('keyboard focus (GR-4 #2 groundwork)', () => {
  for (const locale of ['en-US', 'ar-EG']) {
    test.describe(locale, () => {
      test.use({ locale });

      test('pressing Tab puts a visible orange focus ring on the language switch', async ({ page }) => {
        await page.goto('/');
        const languageSwitch = page.locator('header button[lang]');

        // Tab until the switch has focus, so later header controls don't break this check.
        for (let presses = 0; presses < 10 && !(await languageSwitch.evaluate((el) => el === document.activeElement)); presses++) {
          await page.keyboard.press('Tab');
        }
        await expect(languageSwitch).toBeFocused();
        const focused = languageSwitch;
        expect(await focused.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
        const ring = await focused.evaluate((element) => {
          const style = getComputedStyle(element);
          return { style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
        });
        expect(ring.style).toBe('solid');
        expect(ring.width).toBe('3px');
        // --color-focus, #e05e00
        expect(ring.color).toBe('rgb(224, 94, 0)');
      });
    });
  }
});

test.describe('app shell, Arabic browser', () => {
  test.use({ locale: 'ar-EG' });

  test('A.6 #2, S-13 #4: first visit from an Arabic browser starts in Arabic', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expectNoSeriousAxeViolations(page);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('Content Security Policy (GR-6 #3 groundwork)', () => {
  test('the build allows scripts only from its own origin, with no unsafe-inline or unsafe-eval', async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await page.goto('/');

    const policy = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(policy).toContain("script-src 'self'");
    expect(policy).not.toContain('unsafe-inline');
    expect(policy).not.toContain('unsafe-eval');

    // The app still renders under the policy, with no violation reported.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('an inline script is blocked by the policy', async ({ page }) => {
    await page.goto('/');
    const ran = await page.evaluate(async () => {
      const marker = 'cspProbe';
      const script = document.createElement('script');
      script.textContent = `document.documentElement.dataset.${marker} = 'ran';`;
      document.head.append(script);
      await new Promise((resolve) => setTimeout(resolve, 50));
      return document.documentElement.dataset[marker] === 'ran';
    });
    expect(ran).toBe(false);
  });
});

// S-13 #1, S-21 #1: checks that a screen in Arabic shows no English interface text.
import { expect, type Page } from '@playwright/test';
import { ar } from '../../src/ui/i18n/ar';
import { en, type MessageKey } from '../../src/ui/i18n/en';

/**
 * The English interface fragments to look for: every English string, split at its {placeholders}, keeping
 * fragments of 3 characters or more that hold a Latin letter. Strings that are the same in both languages
 * (such as "—" or "{count} / {max}") are skipped.
 */
const ENGLISH_FRAGMENTS = [
  ...new Set(
    (Object.keys(en) as MessageKey[])
      .filter((key) => en[key] !== ar[key])
      .flatMap((key) => en[key].split(/\{\w+\}/))
      .map((fragment) => fragment.trim())
      .filter((fragment) => fragment.length >= 3 && /[A-Za-z]/.test(fragment)),
  ),
];

/**
 * Returns the English interface fragments found on the page. It ignores user-entered data and values that
 * are isolated in their own direction (plan, course and person names, reasons, amounts and dates, all in
 * <bdi> or dir="auto"), the sign-in screen's demo emails, and three-letter currency codes.
 */
export async function englishLeaks(page: Page): Promise<string[]> {
  return page.evaluate((fragments) => {
    const clone = document.body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('bdi, [dir="auto"], script, style, input, textarea').forEach((element) => {
      element.remove();
    });
    const text = (clone.textContent ?? '')
      .replace(/[\w.+-]+@[\w.-]+/g, ' ')
      .replace(/\b[A-Z]{3}\b/g, ' ');
    const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return fragments.filter((fragment) => new RegExp(`(^|[^A-Za-z])${escape(fragment)}([^A-Za-z]|$)`).test(text));
  }, ENGLISH_FRAGMENTS);
}

/** S-13 #1, S-21 #1, S-14 #4: Arabic, right to left, no English interface text and no Arabic-Indic digits. */
export async function expectArabicScreen(page: Page): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  expect(await englishLeaks(page), 'English interface text on an Arabic screen').toEqual([]);
  const text = await page.locator('body').innerText();
  expect(text, 'Arabic-Indic digits').not.toMatch(/[٠-٩۰-۹]/);
}

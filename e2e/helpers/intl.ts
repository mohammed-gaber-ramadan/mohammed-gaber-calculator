// Expected figures in the interface language, from the browser's own Intl formatting (S-14 #2).
import type { Page } from '@playwright/test';

export type Language = 'en' | 'ar';

export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);

/** "SAR 38,000.00" as shown in the interface language. */
export async function amountIn(page: Page, language: Language, english: string): Promise<string> {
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

/** "26.7%" as shown in the interface language. */
export async function percentIn(page: Page, language: Language, english: string): Promise<string> {
  if (language === 'en') return english;
  const number = Number(english.replace('%', ''));
  return page.evaluate(
    (value) =>
      new Intl.NumberFormat('ar-u-nu-latn', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
        value / 100,
      ),
    number,
  );
}

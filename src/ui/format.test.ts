import { describe, expect, it } from 'vitest';
import { CURRENCIES, minorDigits } from '../domain';
import { formatAmount, formatCount, formatDateTime, formatInputNumber, formatPercent } from './format';

const ARABIC_INDIC = /[٠-٩۰-۹]/;
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('formatAmount', () => {
  it('S-14 #1: Plan E total in English is "SAR 38,000.00"', () => {
    expect(plain(formatAmount(3_800_000n, 'SAR', 'en'))).toBe('SAR 38,000.00');
  });

  it('S-14 #2, #4: Arabic uses Western digits, Arabic formatting and the Arabic SAR symbol', () => {
    const text = formatAmount(3_800_000n, 'SAR', 'ar');
    expect(text).toContain('38,000.00');
    expect(text).toContain('ر.س');
    expect(text).not.toMatch(ARABIC_INDIC);
    expect(text).toBe(
      new Intl.NumberFormat('ar-u-nu-latn', { style: 'currency', currency: 'SAR', minimumFractionDigits: 2 }).format(38000),
    );
  });

  it('S-14 #3: decimal places match the currency, 3 for KWD and 2 for the others', () => {
    for (const currency of CURRENCIES) {
      const places = minorDigits(currency);
      const text = formatAmount(12_345n, currency, 'en');
      expect(text).toMatch(places === 3 ? /12\.345$/ : /123\.45$/);
    }
  });

  it('S-1 #7, A.1 #8: the largest amount is exact, with no scientific notation', () => {
    expect(plain(formatAmount(500_000_000_000_000n, 'SAR', 'en'))).toBe('SAR 5,000,000,000,000.00');
    expect(plain(formatAmount(10n ** 20n + 1n, 'KWD', 'en'))).toBe('KWD 100,000,000,000,000,000.001');
  });

  it('S-1 #5: one halala is "SAR 0.01"', () => {
    expect(plain(formatAmount(1n, 'SAR', 'en'))).toBe('SAR 0.01');
  });
});

describe('formatPercent', () => {
  it('A.1 #4: tenths of a percent, e.g. 26.7% and 499,900.0%', () => {
    expect(formatPercent({ kind: 'value', tenths: 267n }, 'en')).toBe('26.7%');
    expect(formatPercent({ kind: 'value', tenths: 4_999_000n }, 'en')).toBe('499,900.0%');
    expect(formatPercent({ kind: 'value', tenths: 1000n }, 'en')).toBe('100.0%');
  });

  it('A.1 #5, #6: "<0.1%" and ">100.0%"', () => {
    expect(formatPercent({ kind: 'lessThanTenth' }, 'en')).toBe('<0.1%');
    expect(formatPercent({ kind: 'overHundred' }, 'en')).toBe('>100.0%');
  });

  it('S-14 #4: Arabic percentages use Western digits', () => {
    const text = formatPercent({ kind: 'value', tenths: 267n }, 'ar');
    expect(text).toContain('26.7');
    expect(text).not.toMatch(ARABIC_INDIC);
  });
});

describe('formatCount', () => {
  it('S-14 #4: counts have separators and Western digits in both languages', () => {
    expect(formatCount(100_000n, 'en')).toBe('100,000');
    expect(formatCount(100_000n, 'ar')).not.toMatch(ARABIC_INDIC);
  });
});

describe('formatInputNumber', () => {
  it('S-1 #12: "١٢٠٠" becomes "1,200"', () => {
    expect(formatInputNumber('١٢٠٠')).toBe('1,200');
  });

  it('keeps the typed decimals and regroups separators', () => {
    expect(formatInputNumber('12.50')).toBe('12.50');
    expect(formatInputNumber(' 1000000.5 ')).toBe('1,000,000.5');
    expect(formatInputNumber('1,000')).toBe('1,000');
    expect(formatInputNumber('0.01')).toBe('0.01');
    expect(formatInputNumber('۱۲۳۴٫۵')).toBe('1,234.5');
  });

  it('leaves text that is not a number unchanged', () => {
    for (const raw of ['abc', '-5', '12,00', '.5', '', '1e5']) expect(formatInputNumber(raw)).toBe(raw);
  });
});

describe('formatDateTime', () => {
  const stored = '2026-12-13T01:09:00.000Z';

  it('S-14 #5: the same stored UTC value shows 03:09 in Cairo and 04:09 in Riyadh', () => {
    expect(formatDateTime(stored, 'en', 'Africa/Cairo')).toBe('13 December 2026, 03:09');
    expect(formatDateTime(stored, 'en', 'Asia/Riyadh')).toBe('13 December 2026, 04:09');
    expect(stored).toBe('2026-12-13T01:09:00.000Z');
  });

  it('S-14 #4: Arabic dates use Western digits', () => {
    const text = formatDateTime(stored, 'ar', 'Africa/Cairo');
    expect(text).toContain('2026');
    expect(text).toContain('03:09');
    expect(text).not.toMatch(ARABIC_INDIC);
  });
});

// Display formatting for the interface language (Appendix A.6 #3 to #6, S-14).
// Amounts reach Intl as exact decimal strings, never as floating-point numbers (A.1 #2, #8).
import { minorDigits, normalizeNumberText, toDecimalString, type Currency, type Percent } from '../domain';
import type { Language } from './i18n/language';

/** Number locales with Latin digits in both languages (A.6 #3). */
const NUMBER_LOCALE: Record<Language, string> = { en: 'en-US', ar: 'ar-u-nu-latn' };
const DATE_LOCALE: Record<Language, string> = { en: 'en-GB', ar: 'ar-u-nu-latn' };
const DATE_TIME_SEPARATOR: Record<Language, string> = { en: ', ', ar: '، ' };

// Intl.NumberFormat formats decimal strings exactly (ES2023, see intl-decimal.d.ts).
const exact = (text: string) => text as `${number}`;

/** An amount in minor units, e.g. (3800000n, 'SAR', 'en') → "SAR 38,000.00" (A.1 #3, #4, #8). */
export function formatAmount(minor: bigint, currency: Currency, language: Language): string {
  const places = minorDigits(currency);
  return new Intl.NumberFormat(NUMBER_LOCALE[language], {
    style: 'currency',
    currency,
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  }).format(exact(toDecimalString(minor, places)));
}

function formatTenths(tenths: bigint, language: Language): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[language], {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(exact(toDecimalString(tenths, 3)));
}

/** A percentage to 1 decimal place, with "<0.1%" (A.1 #5) and ">100.0%" (A.1 #6). */
export function formatPercent(percent: Percent, language: Language): string {
  switch (percent.kind) {
    case 'value':
      return formatTenths(percent.tenths, language);
    case 'lessThanTenth':
      return `<${formatTenths(1n, language)}`;
    case 'overHundred':
      return `>${formatTenths(1000n, language)}`;
  }
}

/** A whole number with thousands separators, e.g. 100000 → "100,000". */
export function formatCount(value: bigint | number, language: Language): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[language]).format(value);
}

/**
 * The text a number field shows after the user leaves it (S-1 #12): Western digits and thousands
 * separators, decimals kept as typed, e.g. "١٢٠٠" → "1,200", "12.50" → "12.50". Text that is not a
 * number is returned unchanged, so the user can correct it.
 */
export function formatInputNumber(raw: string): string {
  const plain = normalizeNumberText(raw);
  if (plain === null) return raw;
  const [whole = '', fraction] = plain.split('.');
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

const calendarDay = (iso: string) => new Date(`${iso}T00:00:00Z`);

/**
 * A plan's period, e.g. ("2027-01-01", "2027-03-31") → "1 January – 31 March 2027" (A.3). The dates are
 * calendar dates, so they are formatted in UTC and read the same in every time zone (A.6 #6).
 */
export function formatPeriod(start: string, end: string, language: Language): string {
  return new Intl.DateTimeFormat(DATE_LOCALE[language], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatRange(calendarDay(start), calendarDay(end));
}

/** A currency's name in the interface language, e.g. ('KWD', 'en') → "Kuwaiti Dinar". */
export function currencyName(code: Currency, language: Language): string {
  return new Intl.DisplayNames([DATE_LOCALE[language]], { type: 'currency' }).of(code) ?? code;
}

/**
 * A stored UTC timestamp in the browser's time zone, or in `timeZone` when given (A.6 #6, S-14 #5):
 * "2026-12-13T01:09:00.000Z" in Africa/Cairo → "13 December 2026, 03:09".
 */
export function formatDateTime(iso: string, language: Language, timeZone?: string): string {
  const date = new Date(iso);
  const locale = DATE_LOCALE[language];
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone }).format(date);
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(date);
  return `${day}${DATE_TIME_SEPARATOR[language]}${time}`;
}

/** A stored UTC timestamp as a date in the browser's time zone, e.g. "13 December 2026" (S-9 #1, A.6 #6). */
export function formatDate(iso: string, language: Language, timeZone?: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALE[language], { dateStyle: 'long', timeZone }).format(new Date(iso));
}

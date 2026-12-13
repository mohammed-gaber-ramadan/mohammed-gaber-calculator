// Parsing of number fields (Appendix A.3 #1).
// Western and Arabic-Indic digits; thousands separator "," or "٬" in groups of 3;
// decimal point "." or "٫" with a digit on both sides. No signs, exponents or letters.
import { pow10 } from './decimal';

const ARABIC_INDIC_ZERO = 0x0660;
const EXTENDED_ARABIC_INDIC_ZERO = 0x06f0; // ۰, Persian and Urdu keyboards
const ARABIC_THOUSANDS = '٬'; // ٬
const ARABIC_DECIMAL = '٫'; // ٫

/** Converts Arabic-Indic digits and Arabic separators to their Western forms. */
export function normalizeDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - ARABIC_INDIC_ZERO))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - EXTENDED_ARABIC_INDIC_ZERO))
    .replaceAll(ARABIC_THOUSANDS, ',')
    .replaceAll(ARABIC_DECIMAL, '.');
}

// With separators, the first group has no leading zero: "0,500" is not a thousands number.
const WHOLE = /^(?:[1-9]\d{0,2}(?:,\d{3})+|\d+)$/;
const DECIMAL = /^((?:[1-9]\d{0,2}(?:,\d{3})+|\d+))(?:\.(\d+))?$/;

export type WholeNumberResult = { ok: true; value: bigint } | { ok: false; reason: 'empty' | 'format' };

export type DecimalResult = { ok: true; minor: bigint } | { ok: false; reason: 'empty' | 'format' | 'tooManyDecimals' };

/** A whole number with no decimal point, e.g. a team size. */
export function parseWholeNumber(raw: string): WholeNumberResult {
  const text = normalizeDigits(raw).trim();
  if (text === '') return { ok: false, reason: 'empty' };
  if (!WHOLE.test(text)) return { ok: false, reason: 'format' };
  return { ok: true, value: BigInt(text.replaceAll(',', '')) };
}

/** An amount, returned as a whole number of minor units with `maxFractionDigits` decimal places. */
export function parseDecimal(raw: string, maxFractionDigits: number): DecimalResult {
  const text = normalizeDigits(raw).trim();
  if (text === '') return { ok: false, reason: 'empty' };
  const match = DECIMAL.exec(text);
  if (!match) return { ok: false, reason: 'format' };
  const whole = (match[1] ?? '').replaceAll(',', '');
  const fraction = match[2] ?? '';
  if (fraction.length > maxFractionDigits) return { ok: false, reason: 'tooManyDecimals' };
  return { ok: true, minor: BigInt(whole) * pow10(maxFractionDigits) + BigInt(fraction.padEnd(maxFractionDigits, '0') || '0') };
}

/**
 * The value as plain Western text without separators, e.g. "١٢٠٠" → "1200" (S-1 #12),
 * or null when the text is not a valid number. The UI formats it for display.
 */
export function normalizeNumberText(raw: string): string | null {
  const text = normalizeDigits(raw).trim();
  return DECIMAL.test(text) ? text.replaceAll(',', '') : null;
}

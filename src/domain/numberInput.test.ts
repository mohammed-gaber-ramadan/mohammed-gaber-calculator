// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { normalizeDigits, normalizeNumberText, parseDecimal, parseWholeNumber } from './numberInput';

describe('A.3 #1: number input parsing', () => {
  it('converts Arabic-Indic digits and Arabic separators to Western ones', () => {
    expect(normalizeDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
    expect(normalizeDigits('١٬٢٠٠٫٥')).toBe('1,200.5');
    expect(normalizeDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
    expect(parseDecimal('۱۲۰۰', 2)).toEqual({ ok: true, minor: 120000n });
  });

  it('S-1 #12: "١٢٠٠" is read as 1200 and normalised to "1200"', () => {
    expect(parseDecimal('١٢٠٠', 2)).toEqual({ ok: true, minor: 120000n });
    expect(normalizeNumberText('١٢٠٠')).toBe('1200');
    expect(normalizeNumberText(' 1,200.50 ')).toBe('1200.50');
    expect(normalizeNumberText('abc')).toBeNull();
  });

  it('accepts thousands separators only in groups of 3', () => {
    expect(parseWholeNumber('1,200')).toEqual({ ok: true, value: 1200n });
    expect(parseWholeNumber('1,200,000')).toEqual({ ok: true, value: 1200000n });
    expect(parseWholeNumber('١٬٢٠٠')).toEqual({ ok: true, value: 1200n });
    expect(parseWholeNumber('12,00')).toEqual({ ok: false, reason: 'format' });
    expect(parseWholeNumber('1,2,3')).toEqual({ ok: false, reason: 'format' });
    expect(parseWholeNumber('1234,567')).toEqual({ ok: false, reason: 'format' });
    expect(parseWholeNumber(',200')).toEqual({ ok: false, reason: 'format' });
    // A leading-zero group is a mistyped decimal comma, not thousands.
    expect(parseWholeNumber('0,500')).toEqual({ ok: false, reason: 'format' });
    expect(parseDecimal('0,500', 3)).toEqual({ ok: false, reason: 'format' });
    expect(parseWholeNumber('00,100')).toEqual({ ok: false, reason: 'format' });
  });

  it('ignores leading and trailing spaces', () => {
    expect(parseWholeNumber('  25 ')).toEqual({ ok: true, value: 25n });
    expect(parseDecimal(' 12.50 ', 2)).toEqual({ ok: true, minor: 1250n });
  });

  it('reports empty input separately', () => {
    expect(parseWholeNumber('')).toEqual({ ok: false, reason: 'empty' });
    expect(parseWholeNumber('   ')).toEqual({ ok: false, reason: 'empty' });
    expect(parseDecimal('', 2)).toEqual({ ok: false, reason: 'empty' });
  });

  it('rejects letters, signs, exponents and inner spaces', () => {
    for (const raw of ['abc', '-5', '+5', '1e5', '1 200', '12a', '٫', '.', 'Infinity', 'NaN', '0x10']) {
      expect(parseDecimal(raw, 2)).toEqual({ ok: false, reason: 'format' });
    }
  });

  it('whole-number fields take no decimal point: "25.0" and "2.5" are invalid', () => {
    expect(parseWholeNumber('25.0')).toEqual({ ok: false, reason: 'format' });
    expect(parseWholeNumber('2.5')).toEqual({ ok: false, reason: 'format' });
  });

  it('amounts need a digit on both sides of the decimal point', () => {
    expect(parseDecimal('.5', 2)).toEqual({ ok: false, reason: 'format' });
    expect(parseDecimal('5.', 2)).toEqual({ ok: false, reason: 'format' });
    expect(parseDecimal('1.2.3', 2)).toEqual({ ok: false, reason: 'format' });
    expect(parseDecimal('0.5', 2)).toEqual({ ok: true, minor: 50n });
    expect(parseDecimal('١٢٫٥', 2)).toEqual({ ok: true, minor: 1250n });
  });

  it('S-1 #4: KWD takes 3 decimal places; a 4th is too many', () => {
    expect(parseDecimal('12.345', 3)).toEqual({ ok: true, minor: 12345n });
    expect(parseDecimal('12.3456', 3)).toEqual({ ok: false, reason: 'tooManyDecimals' });
    expect(parseDecimal('12.345', 2)).toEqual({ ok: false, reason: 'tooManyDecimals' });
  });

  it('pads to the currency minor unit without floating point', () => {
    expect(parseDecimal('12.5', 3)).toEqual({ ok: true, minor: 12500n });
    expect(parseDecimal('1,000,000,000', 3)).toEqual({ ok: true, minor: 1000000000000n });
    expect(parseDecimal('0.10', 2)).toEqual({ ok: true, minor: 10n });
  });
});

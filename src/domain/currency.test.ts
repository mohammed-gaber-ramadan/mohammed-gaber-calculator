// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CURRENCIES, DEFAULT_CURRENCY, isCurrency, minorDigits } from './currency';

describe('A.1 #3 / A.3 currencies', () => {
  it('lists the six currencies, with SAR as the default', () => {
    expect(CURRENCIES).toEqual(['SAR', 'AED', 'QAR', 'KWD', 'EGP', 'USD']);
    expect(DEFAULT_CURRENCY).toBe('SAR');
  });

  it('S-14 #3: KWD has 3 decimal places, the others 2', () => {
    expect(minorDigits('KWD')).toBe(3);
    for (const c of ['SAR', 'AED', 'QAR', 'EGP', 'USD'] as const) expect(minorDigits(c)).toBe(2);
  });

  it('recognises only the listed currency codes', () => {
    expect(isCurrency('KWD')).toBe(true);
    expect(isCurrency('EUR')).toBe(false);
    expect(isCurrency('sar')).toBe(false);
  });
});

// Currencies and their minor units (Appendix A.1 #3, A.3).

export const CURRENCIES = ['SAR', 'AED', 'QAR', 'KWD', 'EGP', 'USD'] as const;

export type Currency = (typeof CURRENCIES)[number];

export const DEFAULT_CURRENCY: Currency = 'SAR';

/** Decimal places of the currency's minor unit: 3 for KWD (fils), 2 for the others. */
export function minorDigits(currency: Currency): 2 | 3 {
  return currency === 'KWD' ? 3 : 2;
}

export function isCurrency(value: string): value is Currency {
  return (CURRENCIES as readonly string[]).includes(value);
}

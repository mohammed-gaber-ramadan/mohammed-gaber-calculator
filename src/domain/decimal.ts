// Exact integer arithmetic on BigInt (Appendix A.1 #2, #4, #8).
// Money is never a floating-point number: amounts are BigInt counts of the currency's minor unit.

export function pow10(exponent: number): bigint {
  if (!Number.isInteger(exponent) || exponent < 0) throw new RangeError('pow10 needs a whole exponent ≥ 0');
  return 10n ** BigInt(exponent);
}

function checkOperands(numerator: bigint, divisor: bigint): void {
  if (numerator < 0n) throw new RangeError('numerator must be ≥ 0');
  if (divisor <= 0n) throw new RangeError('divisor must be > 0');
}

/** numerator ÷ divisor, rounded half up (A.1 #4). Both operands non-negative, divisor > 0. */
export function divRoundHalfUp(numerator: bigint, divisor: bigint): bigint {
  checkOperands(numerator, divisor);
  return (numerator * 2n + divisor) / (divisor * 2n);
}

/** ⌊numerator ÷ divisor⌋ for non-negative operands, divisor > 0. */
export function divFloor(numerator: bigint, divisor: bigint): bigint {
  checkOperands(numerator, divisor);
  return numerator / divisor;
}

/**
 * Plain decimal text for a scaled integer, e.g. (3800000n, 2) → "38000.00".
 * Never scientific notation (A.1 #8). The UI formats this text for the interface language.
 */
export function toDecimalString(scaled: bigint, fractionDigits: number): string {
  const sign = scaled < 0n ? '-' : '';
  const digits = (scaled < 0n ? -scaled : scaled).toString().padStart(fractionDigits + 1, '0');
  if (fractionDigits === 0) return sign + digits;
  const cut = digits.length - fractionDigits;
  return `${sign}${digits.slice(0, cut)}.${digits.slice(cut)}`;
}

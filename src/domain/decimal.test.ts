// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { divFloor, divRoundHalfUp, pow10, toDecimalString } from './decimal';

describe('A.1 #2 and #4: exact BigInt arithmetic', () => {
  it('pow10 builds powers of ten', () => {
    expect(pow10(0)).toBe(1n);
    expect(pow10(3)).toBe(1000n);
  });

  it('A.1 #4: divRoundHalfUp rounds halves up', () => {
    expect(divRoundHalfUp(100000n, 3n)).toBe(33333n); // 333.333… → 333.33
    expect(divRoundHalfUp(5n, 10n)).toBe(1n); // 0.5 → 1
    expect(divRoundHalfUp(4n, 10n)).toBe(0n);
    expect(divRoundHalfUp(15n, 10n)).toBe(2n);
    expect(divRoundHalfUp(0n, 7n)).toBe(0n);
  });

  it('divFloor truncates towards zero for non-negative values', () => {
    expect(divFloor(19998n, 10000n)).toBe(1n);
    expect(divFloor(0n, 5n)).toBe(0n);
  });

  it('refuses negative numerators and non-positive divisors', () => {
    expect(() => divRoundHalfUp(-1n, 2n)).toThrow(RangeError);
    expect(() => divRoundHalfUp(1n, 0n)).toThrow(RangeError);
    expect(() => divFloor(-1n, 2n)).toThrow(RangeError);
    expect(() => divFloor(1n, -2n)).toThrow(RangeError);
    expect(() => pow10(-1)).toThrow(RangeError);
  });

  it('A.1 #8: toDecimalString never uses scientific notation', () => {
    expect(toDecimalString(500000000000000n, 2)).toBe('5000000000000.00');
    expect(toDecimalString(3800000n, 2)).toBe('38000.00');
    expect(toDecimalString(1n, 2)).toBe('0.01');
    expect(toDecimalString(12345n, 3)).toBe('12.345');
    expect(toDecimalString(267n, 1)).toBe('26.7');
    expect(toDecimalString(42n, 0)).toBe('42');
    expect(toDecimalString(-150n, 2)).toBe('-1.50');
  });
});

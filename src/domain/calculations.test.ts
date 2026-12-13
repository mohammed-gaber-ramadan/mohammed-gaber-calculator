// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { calculateFigures, percentOf, type CalculationInput } from './calculations';

// Plan E in halalas (A.2): 1,200.00 × 25 and 800.00 × 10, team size 25.
const planE = (budget: bigint | null): CalculationInput => ({
  teamSize: 25n,
  courses: [
    { costPerLearner: 120000n, learners: 25n },
    { costPerLearner: 80000n, learners: 10n },
  ],
  budget,
});

describe('A.1 course cost, total and cost per employee', () => {
  it('S-1 #1: Plan E course costs 30,000.00 and 8,000.00, total 38,000.00, per employee 1,520.00', () => {
    const f = calculateFigures(planE(null));
    expect(f.courseCosts).toEqual([3000000n, 800000n]);
    expect(f.totalCost).toBe(3800000n);
    expect(f.costPerEmployee).toBe(152000n);
    expect(f.budget).toBeNull();
  });

  it('S-1 #3: 1,000.00 for a team of 3 is 333.33 per employee (half up)', () => {
    const f = calculateFigures({ teamSize: 3n, courses: [{ costPerLearner: 100000n, learners: 1n }], budget: null });
    expect(f.totalCost).toBe(100000n);
    expect(f.costPerEmployee).toBe(33333n);
  });

  it('A.1 #4: cost per employee rounds half up to the minor unit', () => {
    // 0.05 ÷ 2 = 0.025 → 0.03
    const f = calculateFigures({ teamSize: 2n, courses: [{ costPerLearner: 5n, learners: 1n }], budget: null });
    expect(f.costPerEmployee).toBe(3n);
  });

  it('S-1 #5: 0.01 × 1 for a team of 1 gives 0.01 and 0.01', () => {
    const f = calculateFigures({ teamSize: 1n, courses: [{ costPerLearner: 1n, learners: 1n }], budget: null });
    expect(f.totalCost).toBe(1n);
    expect(f.costPerEmployee).toBe(1n);
  });

  it('S-1 #6: 0.10 + 0.20 is exactly 0.30 (30 halalas)', () => {
    const f = calculateFigures({
      teamSize: 1n,
      courses: [
        { costPerLearner: 10n, learners: 1n },
        { costPerLearner: 20n, learners: 1n },
      ],
      budget: null,
    });
    expect(f.totalCost).toBe(30n);
  });

  it('S-1 #7: largest inputs give 5,000,000,000,000.00 total and 50,000,000.00 per employee exactly', () => {
    const f = calculateFigures({
      teamSize: 100000n,
      courses: Array.from({ length: 50 }, () => ({ costPerLearner: 100000000n, learners: 100000n })),
      budget: 100000000000n,
    });
    expect(f.totalCost).toBe(500000000000000n);
    expect(f.costPerEmployee).toBe(5000000000n);
  });
});

describe('A.2 Plan E budget table', () => {
  it('S-3 #1 / S-4 #2: budget 40,000 → 95.0% used, 2,000.00 remaining, 25 covered (capped), no overspend', () => {
    const b = calculateFigures(planE(4000000n)).budget;
    expect(b).toEqual({
      used: { kind: 'value', tenths: 950n },
      remaining: 200000n,
      employeesCovered: 25n,
      overspend: null,
    });
  });

  it('S-3 #2 / S-5 #2: budget 38,000 → 100.0%, 0.00 remaining, 25 covered, not over budget', () => {
    const b = calculateFigures(planE(3800000n)).budget;
    expect(b).toEqual({
      used: { kind: 'value', tenths: 1000n },
      remaining: 0n,
      employeesCovered: 25n,
      overspend: null,
    });
  });

  it('S-5 #3 / A.1 #6: budget 37,999.99 → >100.0% used, 24 covered, overspend 0.01 (<0.1%)', () => {
    const b = calculateFigures(planE(3799999n)).budget;
    expect(b).toEqual({
      used: { kind: 'overHundred' },
      remaining: 0n,
      employeesCovered: 24n,
      overspend: { amount: 1n, percent: { kind: 'lessThanTenth' } },
    });
  });

  it('S-4 #1 / S-5 #1: budget 30,000 → 126.7% used, 19 covered, overspend 8,000.00 (26.7%)', () => {
    const b = calculateFigures(planE(3000000n)).budget;
    expect(b).toEqual({
      used: { kind: 'value', tenths: 1267n },
      remaining: 0n,
      employeesCovered: 19n,
      overspend: { amount: 800000n, percent: { kind: 'value', tenths: 267n } },
    });
  });
});

describe('A.1 budget figures', () => {
  it('S-3 #3: 0.01 of a 1,000,000,000 budget → <0.1% used, 999,999,999.99 remaining', () => {
    const b = calculateFigures({
      teamSize: 1n,
      courses: [{ costPerLearner: 1n, learners: 1n }],
      budget: 100000000000n,
    }).budget;
    expect(b?.used).toEqual({ kind: 'lessThanTenth' });
    expect(b?.remaining).toBe(99999999999n);
  });

  it('S-4 #3: covered uses exact values: ⌊66.66 × 3 ÷ 100⌋ = 1, not 2', () => {
    const b = calculateFigures({
      teamSize: 3n,
      courses: [{ costPerLearner: 10000n, learners: 1n }],
      budget: 6666n,
    }).budget;
    expect(b?.employeesCovered).toBe(1n);
  });

  it('S-4 #4: Plan E with budget 1,000 covers 0 employees', () => {
    expect(calculateFigures(planE(100000n)).budget?.employeesCovered).toBe(0n);
  });

  it('S-4 #5 / S-5 #5: largest plan with budget 1,000,000,000 → 20 covered, overspend 4,999,000,000,000.00 (499,900.0%)', () => {
    const b = calculateFigures({
      teamSize: 100000n,
      courses: Array.from({ length: 50 }, () => ({ costPerLearner: 100000000n, learners: 100000n })),
      budget: 100000000000n,
    }).budget;
    expect(b?.employeesCovered).toBe(20n);
    expect(b?.overspend).toEqual({ amount: 499900000000000n, percent: { kind: 'value', tenths: 4999000n } });
    expect(b?.used).toEqual({ kind: 'value', tenths: 5000000n });
  });

  it('A.1 #2: B × T in fils at the largest inputs (10¹⁷) stays exact', () => {
    // KWD: budget 1,000,000,000.000 = 10¹² fils, team 100,000 → B × T = 10¹⁷ > 2⁵³.
    const b = calculateFigures({
      teamSize: 100000n,
      courses: [{ costPerLearner: 3n, learners: 1n }],
      budget: 1000000000000n,
    }).budget;
    expect(b?.employeesCovered).toBe(100000n); // capped at T
    const tight = calculateFigures({
      teamSize: 100000n,
      courses: [
        { costPerLearner: 1000000000n, learners: 1000n },
        { costPerLearner: 1n, learners: 1n },
      ],
      budget: 1000000000000n,
    }).budget;
    // ⌊10¹⁷ ÷ (10¹² + 1)⌋ = 99,999: just under the cap, so the floor matters.
    expect(tight?.employeesCovered).toBe(99999n);
  });
});

describe('A.1 #4-#6 percentages', () => {
  it('rounds to tenths, half up', () => {
    expect(percentOf(1n, 2000n)).toEqual({ kind: 'value', tenths: 1n }); // 0.05% → 0.1%
    expect(percentOf(1999n, 2000n)).toEqual({ kind: 'value', tenths: 1000n }); // 99.95% → 100.0%
    expect(percentOf(0n, 5n)).toEqual({ kind: 'value', tenths: 0n });
  });

  it('A.1 #5: above 0 but under 0.05% is <0.1%', () => {
    expect(percentOf(1n, 2001n)).toEqual({ kind: 'lessThanTenth' });
  });
});

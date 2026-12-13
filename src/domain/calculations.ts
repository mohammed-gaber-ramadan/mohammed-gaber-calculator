// The figures of Appendix A.1, computed exactly on BigInt minor units.
import { divFloor, divRoundHalfUp } from './decimal';

export interface CalculationInput {
  teamSize: bigint;
  courses: readonly { costPerLearner: bigint; learners: bigint }[];
  /** Budget in minor units, or null when there is none to compare with. */
  budget: bigint | null;
}

/**
 * A percentage to 1 decimal place, rounded half up (A.1 #4).
 * lessThanTenth: above 0 but under 0.05%, shown as "<0.1%" (A.1 #5).
 * overHundred: over budget but rounding to 100.0%, shown as ">100.0%" (A.1 #6).
 */
export type Percent = { kind: 'value'; tenths: bigint } | { kind: 'lessThanTenth' } | { kind: 'overHundred' };

export interface BudgetFigures {
  used: Percent;
  /** B − Total cost, or 0 when negative. */
  remaining: bigint;
  /** ⌊B × T ÷ Total cost⌋ from exact values, capped at T (A.1 #7). */
  employeesCovered: bigint;
  /** Only when over budget (Total cost > B, A.1 #1). */
  overspend: { amount: bigint; percent: Percent } | null;
}

export interface Figures {
  courseCosts: bigint[];
  totalCost: bigint;
  /** Total cost ÷ T, rounded half up to the minor unit for display. */
  costPerEmployee: bigint;
  budget: BudgetFigures | null;
}

/** part ÷ whole × 100, to tenths of a percent. */
export function percentOf(part: bigint, whole: bigint): Percent {
  const tenths = divRoundHalfUp(part * 1000n, whole);
  if (part > 0n && tenths === 0n) return { kind: 'lessThanTenth' };
  return { kind: 'value', tenths };
}

function budgetFigures(total: bigint, budget: bigint, teamSize: bigint): BudgetFigures {
  const over = total > budget;
  const used = percentOf(total, budget);
  const covered = divFloor(budget * teamSize, total);
  return {
    used: over && used.kind === 'value' && used.tenths === 1000n ? { kind: 'overHundred' } : used,
    remaining: over ? 0n : budget - total,
    employeesCovered: covered > teamSize ? teamSize : covered,
    overspend: over ? { amount: total - budget, percent: percentOf(total - budget, budget) } : null,
  };
}

/**
 * Every A.1 figure for valid inputs: team size ≥ 1, at least one course,
 * every cost and learner count ≥ 1, budget > 0 when given.
 */
export function calculateFigures(input: CalculationInput): Figures {
  const courseCosts = input.courses.map((c) => c.costPerLearner * c.learners);
  const totalCost = courseCosts.reduce((sum, cost) => sum + cost, 0n);
  return {
    courseCosts,
    totalCost,
    costPerEmployee: divRoundHalfUp(totalCost, input.teamSize),
    budget: input.budget === null ? null : budgetFigures(totalCost, input.budget, input.teamSize),
  };
}

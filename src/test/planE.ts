// Plan E from docs/user-stories.md Appendix A.2, as raw field input.
import type { PlanInput } from '../domain';

export function planE(overrides: Partial<PlanInput> = {}): PlanInput {
  return {
    name: 'Plan E',
    periodStart: '2027-01-01',
    periodEnd: '2027-03-31',
    currency: 'SAR',
    teamSize: '25',
    budget: '',
    courses: [
      { name: 'Leadership Essentials', costPerLearner: '1,200.00', learners: '25' },
      { name: 'Excel for Analysts', costPerLearner: '800.00', learners: '10' },
    ],
    ...overrides,
  };
}

/** The largest inputs from S-1 #7: team size 100,000 and 50 courses of 1,000,000 × 100,000 learners. */
export function largestPlan(budget = ''): PlanInput {
  return {
    name: 'Largest',
    periodStart: '2027-01-01',
    periodEnd: '2027-12-31',
    currency: 'SAR',
    teamSize: '100000',
    budget,
    courses: Array.from({ length: 50 }, (_, i) => ({
      name: `Course ${i + 1}`,
      costPerLearner: '1000000',
      learners: '100000',
    })),
  };
}

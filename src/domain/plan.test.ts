// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { evaluatePlan, newPlanInput } from './plan';
import { largestPlan, planE } from '../test/planE';

const withCourse = (index: number, patch: Partial<{ name: string; costPerLearner: string; learners: string }>) => {
  const base = planE();
  return base.courses.map((c, i) => (i === index ? { ...c, ...patch } : c));
};

describe('S-2 #1: a new plan', () => {
  it('has one empty course row, currency SAR and empty fields', () => {
    const p = newPlanInput();
    expect(p.courses).toEqual([{ name: '', costPerLearner: '', learners: '' }]);
    expect(p.currency).toBe('SAR');
    expect([p.name, p.periodStart, p.periodEnd, p.teamSize, p.budget]).toEqual(['', '', '', '', '']);
  });
});

describe('S-1: figures update from the raw fields', () => {
  it('S-1 #1: Plan E gives 30,000.00, 8,000.00, total 38,000.00 and 1,520.00 per employee', () => {
    const { figures } = evaluatePlan(planE());
    expect(figures.courseCosts).toEqual([3000000n, 800000n]);
    expect(figures.totalCost).toBe(3800000n);
    expect(figures.costPerEmployee).toBe(152000n);
  });

  it('S-1 #2: Course B learners 10 → 20 gives total 46,000.00 and 1,840.00 per employee', () => {
    const { figures } = evaluatePlan(planE({ courses: withCourse(1, { learners: '20' }) }));
    expect(figures.totalCost).toBe(4600000n);
    expect(figures.costPerEmployee).toBe(184000n);
  });

  it('S-1 #7: largest inputs stay exact', () => {
    const { figures } = evaluatePlan(largestPlan());
    expect(figures.totalCost).toBe(500000000000000n);
    expect(figures.costPerEmployee).toBe(5000000000n);
  });

  it('S-1 #8 / A.3 #8: an invalid or empty team size hides every figure', () => {
    for (const teamSize of ['', '0', '100,001', '2.5', 'abc']) {
      const { fields, figures } = evaluatePlan(planE({ teamSize, budget: '40000' }));
      expect(fields.teamSize.status, teamSize).not.toBe('valid');
      expect(figures, teamSize).toEqual({ courseCosts: [null, null], totalCost: null, costPerEmployee: null, budget: null });
    }
  });

  it('S-1 #9 / A.3 #8: an invalid cost hides that course cost and the plan figures, not other course costs', () => {
    const { fields, figures } = evaluatePlan(planE({ courses: withCourse(1, { costPerLearner: '-5' }), budget: '40000' }));
    expect(fields.courses[1]?.costPerLearner).toEqual({ status: 'invalid', error: { code: 'costRange' } });
    expect(figures).toEqual({ courseCosts: [3000000n, null], totalCost: null, costPerEmployee: null, budget: null });
  });

  it('A.3 #8: an empty learners field hides the plan figures', () => {
    const { figures } = evaluatePlan(planE({ courses: withCourse(0, { learners: '' }) }));
    expect(figures.courseCosts).toEqual([null, 800000n]);
    expect(figures.totalCost).toBeNull();
  });

  it('S-1 #10: with team size 25, 26 learners is refused', () => {
    const { fields } = evaluatePlan(planE({ courses: withCourse(1, { learners: '26' }) }));
    expect(fields.courses[1]?.learners).toEqual({ status: 'invalid', error: { code: 'learnersRange', max: 25 } });
  });

  it('S-1 #11: lowering team size to 20 flags Course A (25 learners); setting 20 learners clears it', () => {
    const lowered = evaluatePlan(planE({ teamSize: '20' }));
    expect(lowered.fields.courses[0]?.learners).toEqual({
      status: 'invalid',
      error: { code: 'learnersRange', max: 20 },
    });
    expect(lowered.figures.totalCost).toBeNull();

    const fixed = evaluatePlan(planE({ teamSize: '20', courses: withCourse(0, { learners: '20' }) }));
    expect(fixed.fields.courses[0]?.learners.status).toBe('valid');
    expect(fixed.figures.totalCost).toBe(3200000n);
    expect(fixed.figures.costPerEmployee).toBe(160000n);
  });

  it('learners are checked against 100,000 while the team size is not valid', () => {
    const { fields } = evaluatePlan(planE({ teamSize: '', courses: withCourse(0, { learners: '100001' }) }));
    expect(fields.courses[0]?.learners).toEqual({ status: 'invalid', error: { code: 'learnersRange', max: 100000 } });
  });

  it('S-1 #12: Arabic-Indic digits are used in the figures', () => {
    const { figures } = evaluatePlan(planE({ courses: withCourse(0, { costPerLearner: '١٢٠٠' }) }));
    expect(figures.courseCosts[0]).toBe(3000000n);
  });

  it('S-1 #13: switching SAR → KWD keeps 12.50; KWD → SAR flags 12.345', () => {
    const kwd = evaluatePlan(planE({ currency: 'KWD', courses: withCourse(0, { costPerLearner: '12.50' }) }));
    expect(kwd.fields.courses[0]?.costPerLearner).toEqual({ status: 'valid', value: 12500n });

    const sar = evaluatePlan(planE({ currency: 'SAR', courses: withCourse(0, { costPerLearner: '12.345' }) }));
    expect(sar.fields.courses[0]?.costPerLearner).toEqual({
      status: 'invalid',
      error: { code: 'tooManyDecimals', currency: 'SAR', places: 2 },
    });
    expect(sar.figures.totalCost).toBeNull();
  });

  it('A.3 #8: plan name, period and course names never hide a figure', () => {
    const { fields, figures } = evaluatePlan(
      planE({ name: '', periodStart: '2027-02-30', courses: withCourse(0, { name: '   ' }) }),
    );
    expect(fields.name.status).toBe('empty');
    expect(fields.periodStart.status).toBe('invalid');
    expect(fields.courses[0]?.name.status).toBe('empty');
    expect(figures.totalCost).toBe(3800000n);
  });
});

describe('S-2: courses', () => {
  it('S-2 #3: removing Course B changes the total to 30,000.00', () => {
    const { figures } = evaluatePlan(planE({ courses: planE().courses.slice(0, 1) }));
    expect(figures.totalCost).toBe(3000000n);
  });

  it('A.3: no courses is refused and shows no figures; more than 50 is refused', () => {
    const none = evaluatePlan(planE({ courses: [] }));
    expect(none.fields.courseCount).toEqual({ code: 'tooFewCourses' });
    expect(none.figures.totalCost).toBeNull();
    expect(none.canSubmit).toBe(false);

    const many = evaluatePlan(largestPlan('1'));
    expect(many.fields.courseCount).toBeNull();
    const tooMany = evaluatePlan({ ...largestPlan('1'), courses: [...largestPlan().courses, ...planE().courses] });
    expect(tooMany.fields.courseCount).toEqual({ code: 'tooManyCourses' });
    expect(tooMany.canSubmit).toBe(false);
    // A.3 #4: saving a draft needs only a valid plan name and no invalid field.
    expect(none.canSaveDraft).toBe(true);
  });
});

describe('S-3: budget', () => {
  it('S-3 #1: Plan E with budget 40,000 → 95.0% used, 2,000.00 remaining', () => {
    const { figures } = evaluatePlan(planE({ budget: '40,000' }));
    expect(figures.budget?.used).toEqual({ kind: 'value', tenths: 950n });
    expect(figures.budget?.remaining).toBe(200000n);
  });

  it('S-3 #4: an invalid budget hides only the budget figures', () => {
    const { fields, figures } = evaluatePlan(planE({ budget: 'abc' }));
    expect(fields.budget).toEqual({ status: 'invalid', error: { code: 'budgetRange' } });
    expect(figures.totalCost).toBe(3800000n);
    expect(figures.budget).toBeNull();
  });

  it('S-3 #5: an empty budget keeps total and cost per employee', () => {
    const { figures } = evaluatePlan(planE({ budget: '' }));
    expect(figures.totalCost).toBe(3800000n);
    expect(figures.costPerEmployee).toBe(152000n);
    expect(figures.budget).toBeNull();
  });

  it('S-3 #6: 40,000.555 in SAR has too many decimal places', () => {
    const { fields } = evaluatePlan(planE({ budget: '40,000.555' }));
    expect(fields.budget).toEqual({
      status: 'invalid',
      error: { code: 'tooManyDecimals', currency: 'SAR', places: 2 },
    });
  });
});

describe('S-4 and S-5 through the plan', () => {
  it('S-4 #1 / S-5 #1: budget 30,000 → 19 covered, over by 8,000.00 (26.7%)', () => {
    const { figures } = evaluatePlan(planE({ budget: '30000' }));
    expect(figures.budget?.employeesCovered).toBe(19n);
    expect(figures.budget?.overspend).toEqual({ amount: 800000n, percent: { kind: 'value', tenths: 267n } });
  });

  it('S-4 #3: team 3, 100.00 × 1, budget 66.66 → 1 covered', () => {
    const { figures } = evaluatePlan({
      ...newPlanInput(),
      teamSize: '3',
      budget: '66.66',
      courses: [{ name: 'X', costPerLearner: '100.00', learners: '1' }],
    });
    expect(figures.costPerEmployee).toBe(3333n);
    expect(figures.budget?.employeesCovered).toBe(1n);
  });

  it('S-4 #5 / S-5 #5: largest plan with budget 1,000,000,000', () => {
    const { figures } = evaluatePlan(largestPlan('1,000,000,000'));
    expect(figures.budget?.employeesCovered).toBe(20n);
    expect(figures.budget?.overspend).toEqual({
      amount: 499900000000000n,
      percent: { kind: 'value', tenths: 4999000n },
    });
  });

  it('S-5 #2 / #3: 38,000 is not over budget; 37,999.99 is over by 0.01 (<0.1%)', () => {
    expect(evaluatePlan(planE({ budget: '38000' })).figures.budget?.overspend).toBeNull();
    expect(evaluatePlan(planE({ budget: '37,999.99' })).figures.budget?.overspend).toEqual({
      amount: 1n,
      percent: { kind: 'lessThanTenth' },
    });
  });
});

describe('A.3 #4 and #5: saving and submitting', () => {
  it('S-6 #3: an empty plan name blocks saving', () => {
    expect(evaluatePlan(planE({ name: '  ' })).canSaveDraft).toBe(false);
  });

  it('S-6 #4: empty fields are allowed in a draft', () => {
    const draft = { ...newPlanInput(), name: 'Sales onboarding' };
    const result = evaluatePlan(draft);
    expect(result.canSaveDraft).toBe(true);
    expect(result.canSubmit).toBe(false);
  });

  it('S-6 #5: an invalid value (26 learners for a team of 25) blocks saving', () => {
    expect(evaluatePlan(planE({ courses: withCourse(1, { learners: '26' }) })).canSaveDraft).toBe(false);
  });

  it('S-6 #6: an end date before the start date blocks saving', () => {
    expect(evaluatePlan(planE({ periodEnd: '2026-12-31' })).canSaveDraft).toBe(false);
  });

  it('S-7 #1: a complete, valid plan can be submitted', () => {
    expect(evaluatePlan(planE({ budget: '40000' })).canSubmit).toBe(true);
  });

  it('S-7 #2: an over-budget plan can still be submitted (after confirmation in the UI)', () => {
    expect(evaluatePlan(planE({ budget: '30000' })).canSubmit).toBe(true);
  });

  it('S-7 #3: an empty field, an invalid field or no budget blocks submitting', () => {
    expect(evaluatePlan(planE({ budget: '' })).canSubmit).toBe(false);
    expect(evaluatePlan(planE({ budget: '40000', periodEnd: '' })).canSubmit).toBe(false);
    expect(evaluatePlan(planE({ budget: '40000', courses: withCourse(0, { name: '' }) })).canSubmit).toBe(false);
    expect(evaluatePlan(planE({ budget: '40000', courses: withCourse(1, { learners: '26' }) })).canSubmit).toBe(false);
  });
});

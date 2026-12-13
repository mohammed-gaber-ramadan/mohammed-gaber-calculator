// A plan as the manager types it, and its evaluation: field states and figures.
// Which figures show "—" follows Appendix A.3 #8; saving and submitting follow A.3 #4 and #5.
import { calculateFigures, type BudgetFigures } from './calculations';
import { DEFAULT_CURRENCY, type Currency } from './currency';
import {
  TEAM_SIZE_MAX,
  validateBudget,
  validateCostPerLearner,
  validateCourseCount,
  validateCourseName,
  validateLearners,
  validatePeriodEnd,
  validatePeriodStart,
  validatePlanName,
  validateTeamSize,
  type FieldError,
  type FieldState,
} from './validation';

export interface CourseInput {
  name: string;
  costPerLearner: string;
  learners: string;
}

/** The raw text of every field, exactly as typed. */
export interface PlanInput {
  name: string;
  /** ISO 8601 calendar dates, e.g. "2027-01-01", or '' (A.3). */
  periodStart: string;
  periodEnd: string;
  currency: Currency;
  teamSize: string;
  budget: string;
  courses: CourseInput[];
}

export interface CourseFields {
  name: FieldState<string>;
  costPerLearner: FieldState<bigint>;
  learners: FieldState<bigint>;
}

export interface PlanFields {
  name: FieldState<string>;
  periodStart: FieldState<string>;
  periodEnd: FieldState<string>;
  teamSize: FieldState<bigint>;
  budget: FieldState<bigint>;
  courses: CourseFields[];
  courseCount: FieldError | null;
}

/** Every figure is null ("—") when an input it depends on is empty or invalid. */
export interface PlanFigures {
  courseCosts: (bigint | null)[];
  totalCost: bigint | null;
  costPerEmployee: bigint | null;
  budget: BudgetFigures | null;
}

export interface PlanEvaluation {
  fields: PlanFields;
  figures: PlanFigures;
  /** A.3 #4: a valid plan name, and no field holding an invalid value. The course count is not checked here. */
  canSaveDraft: boolean;
  /** A.3 #5: every field valid, 1 to 50 courses and a budget. */
  canSubmit: boolean;
}

/** S-2 #1: a new plan has one empty course row and the default currency. */
export function newPlanInput(): PlanInput {
  return {
    name: '',
    periodStart: '',
    periodEnd: '',
    currency: DEFAULT_CURRENCY,
    teamSize: '',
    budget: '',
    courses: [{ name: '', costPerLearner: '', learners: '' }],
  };
}

const valueOf = <T>(state: FieldState<T>): T | null => (state.status === 'valid' ? state.value : null);

function evaluateFields(input: PlanInput): PlanFields {
  const teamSize = validateTeamSize(input.teamSize);
  // Learners are checked against the team size; while it is not valid, against the largest team size.
  const learnerLimit = valueOf(teamSize) ?? TEAM_SIZE_MAX;
  return {
    name: validatePlanName(input.name),
    periodStart: validatePeriodStart(input.periodStart),
    periodEnd: validatePeriodEnd(input.periodEnd, input.periodStart),
    teamSize,
    budget: validateBudget(input.budget, input.currency),
    courses: input.courses.map((course) => ({
      name: validateCourseName(course.name),
      costPerLearner: validateCostPerLearner(course.costPerLearner, input.currency),
      learners: validateLearners(course.learners, learnerLimit),
    })),
    courseCount: validateCourseCount(input.courses.length),
  };
}

function evaluateFigures(fields: PlanFields): PlanFigures {
  const teamSize = valueOf(fields.teamSize);
  const courses = fields.courses.map((c) => {
    const costPerLearner = valueOf(c.costPerLearner);
    const learners = valueOf(c.learners);
    return costPerLearner === null || learners === null ? null : { costPerLearner, learners };
  });
  const courseCosts = courses.map((c) => (c === null || teamSize === null ? null : c.costPerLearner * c.learners));

  const complete = courses.filter((c) => c !== null);
  if (teamSize === null || fields.courseCount !== null || complete.length !== courses.length) {
    return { courseCosts, totalCost: null, costPerEmployee: null, budget: null };
  }
  const figures = calculateFigures({ teamSize, courses: complete, budget: valueOf(fields.budget) });
  return {
    courseCosts,
    totalCost: figures.totalCost,
    costPerEmployee: figures.costPerEmployee,
    budget: figures.budget,
  };
}

function allStates(fields: PlanFields): FieldState<unknown>[] {
  return [
    fields.name,
    fields.periodStart,
    fields.periodEnd,
    fields.teamSize,
    fields.budget,
    ...fields.courses.flatMap((c) => [c.name, c.costPerLearner, c.learners]),
  ];
}

export function evaluatePlan(input: PlanInput): PlanEvaluation {
  const fields = evaluateFields(input);
  const states = allStates(fields);
  const countOk = fields.courseCount === null;
  return {
    fields,
    figures: evaluateFigures(fields),
    canSaveDraft: fields.name.status === 'valid' && states.every((s) => s.status !== 'invalid'),
    canSubmit: countOk && states.every((s) => s.status === 'valid'),
  };
}

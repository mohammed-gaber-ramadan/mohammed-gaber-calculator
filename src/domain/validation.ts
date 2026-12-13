// Field rules from Appendix A.3. Validators return error codes, never display text:
// the UI turns each code into the message in the interface language.
import { minorDigits, type Currency } from './currency';
import { pow10 } from './decimal';
import { parseDecimal, parseWholeNumber, type DecimalResult } from './numberInput';

export const TEAM_SIZE_MAX = 100_000n;
export const COST_PER_LEARNER_MAX = 1_000_000n; // in major units
export const BUDGET_MAX = 1_000_000_000n; // in major units
export const PLAN_NAME_MAX = 100;
export const PERIOD_MAX = 50;
export const COURSE_NAME_MAX = 100;
export const RETURN_REASON_MIN = 10;
export const RETURN_REASON_MAX = 500;
export const MIN_COURSES = 1;
export const MAX_COURSES = 50;

export type FieldError =
  | { code: 'required' }
  | { code: 'tooLong'; max: number }
  | { code: 'teamSizeRange' }
  | { code: 'costRange' }
  | { code: 'budgetRange' }
  | { code: 'learnersRange'; max: number }
  | { code: 'tooManyDecimals'; currency: Currency; places: number }
  | { code: 'reasonLength' }
  | { code: 'tooFewCourses' }
  | { code: 'tooManyCourses' };

/**
 * valid: the parsed value. For text fields it is trimmed, for checking only: storage keeps the
 * raw text from PlanInput, exactly as typed (A.3 #6). empty: nothing entered (allowed in a draft, A.3 #4);
 * `error` is what to show if the field is required at that moment. invalid: a value that breaks the rule.
 */
export type FieldState<T> =
  | { status: 'valid'; value: T }
  | { status: 'empty'; error: FieldError }
  | { status: 'invalid'; error: FieldError };

const valid = <T>(value: T): FieldState<T> => ({ status: 'valid', value });
const empty = (error: FieldError): FieldState<never> => ({ status: 'empty', error });
const invalid = (error: FieldError): FieldState<never> => ({ status: 'invalid', error });

/** Length in Unicode code points (A.3 #7). */
function codePointLength(text: string): number {
  return Array.from(text).length;
}

function validateText(raw: string, max: number): FieldState<string> {
  const text = raw.trim();
  if (text === '') return empty({ code: 'required' });
  if (codePointLength(text) > max) return invalid({ code: 'tooLong', max });
  return valid(text);
}

export const validatePlanName = (raw: string): FieldState<string> => validateText(raw, PLAN_NAME_MAX);
export const validatePeriod = (raw: string): FieldState<string> => validateText(raw, PERIOD_MAX);
export const validateCourseName = (raw: string): FieldState<string> => validateText(raw, COURSE_NAME_MAX);

export function validateReturnReason(raw: string): FieldState<string> {
  const text = raw.trim();
  const error: FieldError = { code: 'reasonLength' };
  if (text === '') return empty(error);
  const length = codePointLength(text);
  if (length < RETURN_REASON_MIN || length > RETURN_REASON_MAX) return invalid(error);
  return valid(text);
}

function validateWhole(raw: string, max: bigint, error: FieldError): FieldState<bigint> {
  const parsed = parseWholeNumber(raw);
  if (!parsed.ok) return parsed.reason === 'empty' ? empty(error) : invalid(error);
  if (parsed.value < 1n || parsed.value > max) return invalid(error);
  return valid(parsed.value);
}

export function validateTeamSize(raw: string): FieldState<bigint> {
  return validateWhole(raw, TEAM_SIZE_MAX, { code: 'teamSizeRange' });
}

/** Learners: a whole number from 1 to `teamSize`. */
export function validateLearners(raw: string, teamSize: bigint): FieldState<bigint> {
  return validateWhole(raw, teamSize, { code: 'learnersRange', max: Number(teamSize) });
}

function validateAmount(raw: string, currency: Currency, maxMajor: bigint, rangeError: FieldError): FieldState<bigint> {
  const places = minorDigits(currency);
  const parsed: DecimalResult = parseDecimal(raw, places);
  if (!parsed.ok) {
    if (parsed.reason === 'empty') return empty(rangeError);
    if (parsed.reason === 'tooManyDecimals') return invalid({ code: 'tooManyDecimals', currency, places });
    return invalid(rangeError);
  }
  if (parsed.minor <= 0n || parsed.minor > maxMajor * pow10(places)) return invalid(rangeError);
  return valid(parsed.minor);
}

/** Cost per learner in minor units: greater than 0, at most 1,000,000. */
export function validateCostPerLearner(raw: string, currency: Currency): FieldState<bigint> {
  return validateAmount(raw, currency, COST_PER_LEARNER_MAX, { code: 'costRange' });
}

/** Budget in minor units: greater than 0, at most 1,000,000,000. */
export function validateBudget(raw: string, currency: Currency): FieldState<bigint> {
  return validateAmount(raw, currency, BUDGET_MAX, { code: 'budgetRange' });
}

export function validateCourseCount(count: number): FieldError | null {
  if (count < MIN_COURSES) return { code: 'tooFewCourses' };
  if (count > MAX_COURSES) return { code: 'tooManyCourses' };
  return null;
}

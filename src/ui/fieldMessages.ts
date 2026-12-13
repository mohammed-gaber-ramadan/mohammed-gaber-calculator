// Turns a domain FieldError code into the message for the interface language (A.3 #2).
import {
  BUDGET_MAX,
  COST_PER_LEARNER_MAX,
  MAX_COURSES,
  RETURN_REASON_MAX,
  RETURN_REASON_MIN,
  TEAM_SIZE_MAX,
  type FieldError,
} from '../domain';
import { formatCount } from './format';
import { fillText } from './i18n/fill';
import type { MessageKey } from './i18n/en';
import type { Language } from './i18n/language';

/** Which text field a "required" or "too long" error belongs to. */
export type TextField = 'planName' | 'periodStart' | 'periodEnd' | 'courseName';

const REQUIRED: Record<TextField, MessageKey> = {
  planName: 'errorPlanNameRequired',
  periodStart: 'errorPeriodStartRequired',
  periodEnd: 'errorPeriodEndRequired',
  courseName: 'errorCourseNameRequired',
};

const TOO_LONG: Partial<Record<TextField, MessageKey>> = {
  planName: 'errorPlanNameTooLong',
  courseName: 'errorCourseNameTooLong',
};

export function fieldMessage(
  error: FieldError,
  t: (key: MessageKey) => string,
  language: Language,
  textField: TextField = 'planName',
  /** False while no valid team size is entered: learners are then checked against 100,000 (A.3 #8). */
  teamSizeKnown = true,
): string {
  const count = (value: bigint | number) => formatCount(value, language);
  switch (error.code) {
    case 'required':
      return t(REQUIRED[textField]);
    case 'tooLong':
      return fillText(t(TOO_LONG[textField] ?? 'errorPlanNameTooLong'), { max: count(error.max) });
    case 'teamSizeRange':
      return fillText(t('errorTeamSize'), { max: count(TEAM_SIZE_MAX) });
    case 'costRange':
      return fillText(t('errorCost'), { max: count(COST_PER_LEARNER_MAX) });
    case 'budgetRange':
      return fillText(t('errorBudget'), { max: count(BUDGET_MAX) });
    case 'learnersRange':
      return fillText(t(teamSizeKnown ? 'errorLearners' : 'errorLearnersNoTeamSize'), { max: count(error.max) });
    case 'tooManyDecimals':
      return fillText(t('errorDecimals'), { places: count(error.places), currency: error.currency });
    case 'reasonLength':
      return fillText(t('errorReason'), { min: count(RETURN_REASON_MIN), max: count(RETURN_REASON_MAX) });
    case 'invalidDate':
      return t('errorInvalidDate');
    case 'endBeforeStart':
      return t('errorEndBeforeStart');
    case 'tooFewCourses':
      return t('errorTooFewCourses');
    case 'tooManyCourses':
      return fillText(t('errorTooManyCourses'), { max: count(MAX_COURSES) });
  }
}

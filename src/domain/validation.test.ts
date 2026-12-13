// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  MAX_COURSES,
  validateBudget,
  validateCostPerLearner,
  validateCourseCount,
  validateCourseName,
  validateLearners,
  validatePeriodEnd,
  validatePeriodStart,
  isCalendarDate,
  validatePlanName,
  validateReturnReason,
  trimmedLength,
  validateTeamSize,
} from './validation';

const invalid = (error: object) => ({ status: 'invalid', error });

describe('A.3 team size', () => {
  it('S-1 #8: empty, 0, 100,001, 2.5 and "abc" break the rule', () => {
    expect(validateTeamSize('')).toEqual({ status: 'empty', error: { code: 'teamSizeRange' } });
    for (const raw of ['0', '100,001', '100001', '2.5', 'abc']) {
      expect(validateTeamSize(raw), raw).toEqual(invalid({ code: 'teamSizeRange' }));
    }
  });

  it('S-1 #8: 1 and 100,000 are accepted', () => {
    expect(validateTeamSize('1')).toEqual({ status: 'valid', value: 1n });
    expect(validateTeamSize('100,000')).toEqual({ status: 'valid', value: 100000n });
  });
});

describe('A.3 cost per learner', () => {
  it('S-1 #9: 0, -5, 1,000,000.01 and "abc" break the rule', () => {
    for (const raw of ['0', '-5', '1,000,000.01', 'abc', '0.00']) {
      expect(validateCostPerLearner(raw, 'SAR'), raw).toEqual(invalid({ code: 'costRange' }));
    }
    expect(validateCostPerLearner('', 'SAR')).toEqual({ status: 'empty', error: { code: 'costRange' } });
  });

  it('S-1 #9: exactly 1,000,000 is accepted', () => {
    expect(validateCostPerLearner('1,000,000', 'SAR')).toEqual({ status: 'valid', value: 100000000n });
    expect(validateCostPerLearner('1000000.000', 'KWD')).toEqual({ status: 'valid', value: 1000000000n });
  });

  it('S-1 #4: KWD accepts 12.345 and rejects 12.3456 with the decimals message', () => {
    expect(validateCostPerLearner('12.345', 'KWD')).toEqual({ status: 'valid', value: 12345n });
    expect(validateCostPerLearner('12.3456', 'KWD')).toEqual(
      invalid({ code: 'tooManyDecimals', currency: 'KWD', places: 3 }),
    );
  });

  it('S-1 #13: 12.50 in SAR is kept in KWD; 12.345 in KWD is too precise for SAR', () => {
    expect(validateCostPerLearner('12.50', 'SAR')).toEqual({ status: 'valid', value: 1250n });
    expect(validateCostPerLearner('12.50', 'KWD')).toEqual({ status: 'valid', value: 12500n });
    expect(validateCostPerLearner('12.345', 'SAR')).toEqual(
      invalid({ code: 'tooManyDecimals', currency: 'SAR', places: 2 }),
    );
  });

  it('S-1 #5: 0.01 is the smallest SAR amount accepted', () => {
    expect(validateCostPerLearner('0.01', 'SAR')).toEqual({ status: 'valid', value: 1n });
  });
});

describe('A.3 learners', () => {
  it('S-1 #10: with team size 25, 26 is refused and 25 accepted', () => {
    expect(validateLearners('26', 25n)).toEqual(invalid({ code: 'learnersRange', max: 25 }));
    expect(validateLearners('25', 25n)).toEqual({ status: 'valid', value: 25n });
  });

  it('refuses 0, decimals and text, and reports empty', () => {
    for (const raw of ['0', '1.5', 'x', '-1']) {
      expect(validateLearners(raw, 25n), raw).toEqual(invalid({ code: 'learnersRange', max: 25 }));
    }
    expect(validateLearners('', 25n)).toEqual({ status: 'empty', error: { code: 'learnersRange', max: 25 } });
  });
});

describe('A.3 budget', () => {
  it('S-3 #4: 0, -1, 1,000,000,000.01 and "abc" break the rule; 1,000,000,000 is accepted', () => {
    for (const raw of ['0', '-1', '1,000,000,000.01', 'abc']) {
      expect(validateBudget(raw, 'SAR'), raw).toEqual(invalid({ code: 'budgetRange' }));
    }
    expect(validateBudget('1,000,000,000', 'SAR')).toEqual({ status: 'valid', value: 100000000000n });
    expect(validateBudget('', 'SAR')).toEqual({ status: 'empty', error: { code: 'budgetRange' } });
  });

  it('S-3 #6: 40,000.555 in SAR has too many decimal places', () => {
    expect(validateBudget('40,000.555', 'SAR')).toEqual(
      invalid({ code: 'tooManyDecimals', currency: 'SAR', places: 2 }),
    );
  });
});

describe('A.3 text fields (length in code points after trimming)', () => {
  it('plan name: required, at most 100', () => {
    expect(validatePlanName('  ')).toEqual({ status: 'empty', error: { code: 'required' } });
    expect(validatePlanName(' Sales onboarding ')).toEqual({ status: 'valid', value: 'Sales onboarding' });
    expect(validatePlanName('a'.repeat(100)).status).toBe('valid');
    expect(validatePlanName('a'.repeat(101))).toEqual(invalid({ code: 'tooLong', max: 100 }));
  });

  it('A.3: period dates are required real calendar dates', () => {
    expect(validatePeriodStart('2027-01-01')).toEqual({ status: 'valid', value: '2027-01-01' });
    expect(validatePeriodStart('')).toEqual({ status: 'empty', error: { code: 'required' } });
    for (const raw of ['2027-02-29', '2027-13-01', '2027-04-31', '27-01-01', 'Q1 2027', '0000-01-01']) {
      expect(validatePeriodStart(raw)).toEqual(invalid({ code: 'invalidDate' }));
    }
    expect(isCalendarDate('2028-02-29')).toBe(true);
    expect(isCalendarDate('2100-02-29')).toBe(false);
    expect(isCalendarDate('2000-02-29')).toBe(true);
  });

  it('S-6 #6: an end date before the start date is refused; the same day is accepted', () => {
    expect(validatePeriodEnd('2026-12-31', '2027-01-01')).toEqual(invalid({ code: 'endBeforeStart' }));
    expect(validatePeriodEnd('2027-01-01', '2027-01-01').status).toBe('valid');
    expect(validatePeriodEnd('2027-03-31', '')).toEqual({ status: 'valid', value: '2027-03-31' });
    expect(validatePeriodEnd('2027-03-31', 'bad').status).toBe('valid');
    expect(validatePeriodEnd('', '2027-01-01')).toEqual({ status: 'empty', error: { code: 'required' } });
  });

  it('S-2 #6: course name of 100 characters is accepted, 101 is not', () => {
    expect(validateCourseName('c'.repeat(100)).status).toBe('valid');
    expect(validateCourseName('c'.repeat(101))).toEqual(invalid({ code: 'tooLong', max: 100 }));
  });

  it('S-2 #7: a course name of only spaces is required', () => {
    expect(validateCourseName('     ')).toEqual({ status: 'empty', error: { code: 'required' } });
  });

  it('S-2 #8: markup and Arabic text are kept exactly as typed', () => {
    expect(validateCourseName('<b>Excel</b>')).toEqual({ status: 'valid', value: '<b>Excel</b>' });
    expect(validateCourseName('مهارات القيادة')).toEqual({ status: 'valid', value: 'مهارات القيادة' });
  });

  it('A.3 #7: emoji and Arabic letters count as one character each', () => {
    expect(validateCourseName('😀'.repeat(100)).status).toBe('valid');
    expect(validateCourseName('😀'.repeat(101)).status).toBe('invalid');
    expect(validateCourseName('م'.repeat(100)).status).toBe('valid');
  });

  it('S-18 #2-#4: return reason is 10 to 500 characters after trimming', () => {
    expect(validateReturnReason('  0123456789  ')).toEqual({ status: 'valid', value: '0123456789' });
    expect(validateReturnReason('012345678')).toEqual(invalid({ code: 'reasonLength' }));
    expect(validateReturnReason('          ')).toEqual({ status: 'empty', error: { code: 'reasonLength' } });
    expect(validateReturnReason('r'.repeat(500)).status).toBe('valid');
    expect(validateReturnReason('r'.repeat(501))).toEqual(invalid({ code: 'reasonLength' }));
  });

  it('S-18 #1, A.3 #7: the reason counter counts code points after trimming', () => {
    expect(trimmedLength('')).toBe(0);
    expect(trimmedLength('   ')).toBe(0);
    expect(trimmedLength('  abc  ')).toBe(3);
    expect(trimmedLength('مرحبا😀')).toBe(6);
  });

  it('S-10 #3: line breaks inside a reason are kept', () => {
    expect(validateReturnReason('Line one\nLine two <script>')).toEqual({
      status: 'valid',
      value: 'Line one\nLine two <script>',
    });
  });
});

describe('A.3 course count', () => {
  it('S-2 #4/#5: a plan has 1 to 50 courses', () => {
    expect(MAX_COURSES).toBe(50);
    expect(validateCourseCount(0)).toEqual({ code: 'tooFewCourses' });
    expect(validateCourseCount(1)).toBeNull();
    expect(validateCourseCount(50)).toBeNull();
    expect(validateCourseCount(51)).toEqual({ code: 'tooManyCourses' });
  });
});

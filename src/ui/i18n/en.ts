/** English interface text. The single source for every English string (A.6). */
export const en = {
  appName: 'Training Budget Calculator',
  languageSwitch: 'العربية',

  // Sign-in (S-12, S-20, DR-3)
  signInHeading: 'Sign in',
  signInIntro: 'Plan training costs against your budget and send plans for approval.',
  emailLabel: 'Email',
  passwordLabel: 'Password',
  signInButton: 'Sign in',
  signInEmpty: 'Enter your email and password.',
  signInIncorrect: 'Email or password is incorrect.',
  demoCredentialsHeading: 'Public demo credentials, not secret',
  demoCredentialsIntro: 'Choose an account to fill in its email and password.',
  useAccount: 'Use {name}’s account',

  // Header
  roleManager: 'L&D Manager',
  roleApprover: 'Finance/HR Approver',
  signOut: 'Sign out',

  // Screens
  myPlansHeading: 'My plans',
  newPlanHeading: 'New plan',
  awaitingDecisionHeading: 'Awaiting decision',
  noAccess: 'You don’t have access to this page.',
  backToMyPlans: 'Back to my plans',
  backToAwaitingDecision: 'Back to Awaiting decision',
  planNotFound: 'Plan not found',
  loading: 'Loading…',
  storageUnreadable: 'Some saved data could not be read.',

  // Plan editor (S-1 to S-5)
  planDetailsHeading: 'Plan details',
  planNameLabel: 'Plan name',
  periodLegend: 'Period',
  periodStartLabel: 'Start date',
  periodEndLabel: 'End date',
  periodHint: 'Choose a start date and an end date.',
  currencyLabel: 'Currency',
  teamSizeLabel: 'Team size',
  budgetLabel: 'Budget ({currency})',
  coursesHeading: 'Courses',
  courseLegend: 'Course {number}',
  currencyOption: '{code} – {name}',
  courseNameLabel: 'Course name',
  costPerLearnerLabel: 'Cost per learner ({currency})',
  learnersLabel: 'Learners',
  courseCostLabel: 'Course cost',
  addCourse: 'Add course',
  removeCourse: 'Remove course {number}',
  removeNamedCourse: 'Remove course {number}: {name}',

  // Results (S-1, S-3, S-4, S-5)
  resultsHeading: 'Results',
  totalCostLabel: 'Total cost',
  costPerEmployeeLabel: 'Cost per employee',
  budgetUsedLabel: 'Budget used',
  remainingLabel: 'Remaining',
  employeesCoveredLabel: 'Employees covered',
  employeesCovered: '{covered} of {team} employees covered',
  amountWithPercent: '{amount} ({percent})',
  overBudget: 'Over budget by {amount} ({percent})',
  overBudgetMarker: 'Over budget',
  withinBudgetAnnouncement: 'The plan is within budget.',
  resultsFixFields: 'Fix the highlighted fields to see the results.',
  resultsEnterValues: 'Enter the team size and courses to see the results.',
  seeResults: 'See results',
  noValue: '—',

  // Field messages (Appendix A.3)
  errorPlanNameRequired: 'Plan name is required.',
  errorPlanNameTooLong: 'Plan name must be {max} characters or fewer.',
  errorPeriodStartRequired: 'Start date is required.',
  errorPeriodEndRequired: 'End date is required.',
  errorInvalidDate: 'Enter a valid date.',
  errorEndBeforeStart: 'End date must be on or after the start date.',
  errorCourseNameRequired: 'Course name is required.',
  errorCourseNameTooLong: 'Course name must be {max} characters or fewer.',
  errorTeamSize: 'Team size must be a whole number from 1 to {max}.',
  errorCost: 'Cost per learner must be greater than 0 and at most {max}.',
  errorBudget: 'Budget must be greater than 0 and at most {max}.',
  errorLearners: 'Learners must be a whole number from 1 to {max} (the team size).',
  errorLearnersNoTeamSize: 'Learners must be a whole number from 1 to {max}.',
  errorDecimals: 'Use at most {places} decimal places for {currency}.',
  errorTooFewCourses: 'Add at least one course.',
  errorTooManyCourses: 'A plan can have at most {max} courses.',
  errorReason: 'Reason must be {min} to {max} characters.',
};

export type Messages = Record<keyof typeof en, string>;
export type MessageKey = keyof Messages;

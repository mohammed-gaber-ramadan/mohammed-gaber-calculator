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
};

export type Messages = Record<keyof typeof en, string>;
export type MessageKey = keyof Messages;

import type { Messages } from './en';

/** Arabic interface text. Typed as Messages, so a missing or extra key fails the type check. */
export const ar: Messages = {
  appName: 'حاسبة ميزانية التدريب',
  languageSwitch: 'English',

  signInHeading: 'تسجيل الدخول',
  signInIntro: 'خطط لتكاليف التدريب مقارنة بميزانيتك وأرسل الخطط للاعتماد.',
  emailLabel: 'البريد الإلكتروني',
  passwordLabel: 'كلمة المرور',
  signInButton: 'تسجيل الدخول',
  signInEmpty: 'أدخل بريدك الإلكتروني وكلمة المرور.',
  signInIncorrect: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  demoCredentialsHeading: 'بيانات دخول تجريبية عامة، وليست سرية',
  demoCredentialsIntro: 'اختر حسابًا لتعبئة بريده الإلكتروني وكلمة مروره.',
  useAccount: 'استخدام حساب {name}',

  roleManager: 'مدير التعلم والتطوير',
  roleApprover: 'معتمِد المالية والموارد البشرية',
  signOut: 'تسجيل الخروج',

  myPlansHeading: 'خططي',
  newPlanHeading: 'خطة جديدة',
  awaitingDecisionHeading: 'بانتظار القرار',
  noAccess: 'ليس لديك صلاحية الوصول إلى هذه الصفحة.',
  backToMyPlans: 'العودة إلى خططي',
  backToAwaitingDecision: 'العودة إلى «بانتظار القرار»',
  planNotFound: 'الخطة غير موجودة',
  loading: 'جارٍ التحميل…',
  storageUnreadable: 'تعذّرت قراءة بعض البيانات المحفوظة.',
};

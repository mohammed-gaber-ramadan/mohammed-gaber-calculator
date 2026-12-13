/** English interface text. The single source for every English string (A.6). */
export const en = {
  appName: 'Training Budget Calculator',
  languageSwitch: 'العربية',
  shellHeading: 'Training Budget Calculator',
  shellIntro: 'Plan training costs against your budget and send plans for approval.',
};

export type Messages = Record<keyof typeof en, string>;
export type MessageKey = keyof Messages;

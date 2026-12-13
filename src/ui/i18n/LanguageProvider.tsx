import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { LanguageContext, type LanguageContextValue } from './LanguageContext';
import {
  applyDocumentLanguage,
  detectInitialLanguage,
  directionOf,
  messages,
  saveLanguage,
  type Language,
} from './language';

function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() =>
    detectInitialLanguage(browserStorage(), navigator.languages),
  );

  useLayoutEffect(() => {
    applyDocumentLanguage(document, language);
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    saveLanguage(browserStorage(), next);
    setLanguageState(next);
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      direction: directionOf(language),
      setLanguage,
      t: (key) => messages[language][key],
    }),
    [language, setLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

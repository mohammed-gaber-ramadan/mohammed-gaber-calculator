import { ar } from './ar';
import { en, type Messages } from './en';

export type Language = 'en' | 'ar';
export type Direction = 'ltr' | 'rtl';

export const LANGUAGE_STORAGE_KEY = 'tbc.language';

export const messages: Record<Language, Messages> = { en, ar };

export function directionOf(language: Language): Direction {
  return language === 'ar' ? 'rtl' : 'ltr';
}

export function otherLanguage(language: Language): Language {
  return language === 'ar' ? 'en' : 'ar';
}

function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'ar';
}

/**
 * A.6 #2: a saved choice wins. Otherwise Arabic if the browser's preferred language is Arabic,
 * otherwise English.
 */
export function detectInitialLanguage(
  storage: Pick<Storage, 'getItem'> | undefined,
  preferredLanguages: readonly string[],
): Language {
  const saved = readSaved(storage);
  if (saved) return saved;
  const first = preferredLanguages[0]?.toLowerCase() ?? '';
  return first === 'ar' || first.startsWith('ar-') ? 'ar' : 'en';
}

function readSaved(storage: Pick<Storage, 'getItem'> | undefined): Language | undefined {
  try {
    const value = storage?.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Saves the choice. Storage may be full or unavailable; the language still changes for this visit. */
export function saveLanguage(storage: Pick<Storage, 'setItem'> | undefined, language: Language): void {
  try {
    storage?.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Not saved: the choice still applies until the page is reloaded.
  }
}

/** A.6 #1: sets the page language and direction. */
export function applyDocumentLanguage(doc: Document, language: Language): void {
  doc.documentElement.lang = language;
  doc.documentElement.dir = directionOf(language);
  doc.title = messages[language].appName;
}

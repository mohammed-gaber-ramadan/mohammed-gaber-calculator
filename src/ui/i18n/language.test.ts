import { describe, expect, it } from 'vitest';
import { ar } from './ar';
import { en } from './en';
import {
  LANGUAGE_STORAGE_KEY,
  applyDocumentLanguage,
  detectInitialLanguage,
  directionOf,
  saveLanguage,
} from './language';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

const throwingStorage = {
  getItem: (): string | null => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('full');
  },
};

describe('translations', () => {
  it('A.6 #1: English and Arabic have exactly the same keys', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
  });

  it('A.6 #1: no Arabic string is empty', () => {
    for (const value of Object.values(ar)) expect(value.trim()).not.toBe('');
  });

  it('A.6 #3: no translation contains Arabic-Indic digits', () => {
    for (const value of [...Object.values(en), ...Object.values(ar)]) expect(value).not.toMatch(/[٠-٩]/);
  });
});

describe('detectInitialLanguage (A.6 #2)', () => {
  it('starts in Arabic when the browser prefers Arabic', () => {
    expect(detectInitialLanguage(memoryStorage(), ['ar-EG', 'en'])).toBe('ar');
    expect(detectInitialLanguage(memoryStorage(), ['ar'])).toBe('ar');
  });

  it('starts in English for any other preferred language, or none', () => {
    expect(detectInitialLanguage(memoryStorage(), ['en-US', 'ar'])).toBe('en');
    expect(detectInitialLanguage(memoryStorage(), ['fr'])).toBe('en');
    expect(detectInitialLanguage(memoryStorage(), ['arn'])).toBe('en');
    expect(detectInitialLanguage(memoryStorage(), [])).toBe('en');
    expect(detectInitialLanguage(undefined, [])).toBe('en');
  });

  it('a saved choice wins over the browser language', () => {
    expect(detectInitialLanguage(memoryStorage({ [LANGUAGE_STORAGE_KEY]: 'en' }), ['ar'])).toBe('en');
    expect(detectInitialLanguage(memoryStorage({ [LANGUAGE_STORAGE_KEY]: 'ar' }), ['en'])).toBe('ar');
  });

  it('ignores a malformed saved value', () => {
    expect(detectInitialLanguage(memoryStorage({ [LANGUAGE_STORAGE_KEY]: '<script>' }), ['en'])).toBe('en');
  });

  it('falls back to the browser language when storage is unavailable', () => {
    expect(detectInitialLanguage(throwingStorage, ['ar'])).toBe('ar');
  });
});

describe('saveLanguage', () => {
  it('saves the choice so it survives a reload', () => {
    const storage = memoryStorage();
    saveLanguage(storage, 'ar');
    expect(detectInitialLanguage(storage, ['en'])).toBe('ar');
  });

  it('does not throw when storage is full or blocked', () => {
    expect(() => {
      saveLanguage(throwingStorage, 'ar');
    }).not.toThrow();
    expect(() => {
      saveLanguage(undefined, 'ar');
    }).not.toThrow();
  });
});

describe('applyDocumentLanguage (A.6 #1)', () => {
  it('sets lang, dir and the title for Arabic and back for English', () => {
    applyDocumentLanguage(document, 'ar');
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(document.title).toBe(ar.appName);

    applyDocumentLanguage(document, 'en');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
    expect(document.title).toBe(en.appName);
  });

  it('maps each language to its direction', () => {
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { useLanguage } from './i18n/LanguageContext';
import { LanguageProvider } from './i18n/LanguageProvider';
import { LANGUAGE_STORAGE_KEY } from './i18n/language';

function renderApp() {
  return render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}

describe('app shell language switch', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
  });

  it('A.6 #1: starts in English and switches the whole page to Arabic, right to left', async () => {
    renderApp();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Training Budget Calculator');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');

    await userEvent.click(screen.getByRole('button', { name: 'العربية' }));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('حاسبة ميزانية التدريب');
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('lang', 'en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
  });

  it('A.6 #2: starts in Arabic when the browser prefers Arabic', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ar-SA']);
    renderApp();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
  });

  it('A.6 #2: a remembered choice is used on the next visit', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
    renderApp();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('حاسبة ميزانية التدريب');
  });

  it('useLanguage outside the provider fails loudly', () => {
    function Orphan() {
      useLanguage();
      return null;
    }
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Orphan />)).toThrow(/LanguageProvider/);
  });
});

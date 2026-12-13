import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { useLanguage } from './i18n/LanguageContext';
import { LanguageProvider } from './i18n/LanguageProvider';
import { LANGUAGE_STORAGE_KEY } from './i18n/language';
import { SessionProvider } from './session/SessionProvider';

function renderApp() {
  return render(
    <LanguageProvider>
      <SessionProvider>
        <App />
      </SessionProvider>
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
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');

    await userEvent.click(screen.getByRole('button', { name: 'العربية' }));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('تسجيل الدخول');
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
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('تسجيل الدخول');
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

describe('sign-in in the app', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
  });

  it('S-12 #1, DR-3 #3, DR-1 #1: choosing the manager account and signing in lands on My plans with samples loaded', async () => {
    renderApp();
    await userEvent.click(screen.getByRole('button', { name: 'Use Layla Hassan’s account' }));
    expect(screen.getByLabelText('Email')).toHaveValue('layla.manager@demo.example');
    expect(screen.getByLabelText('Password')).toHaveValue('Demo-Manager-2026');

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'My plans' })).toBeVisible();
    expect(screen.getByText('L&D Manager')).toBeVisible();
    expect(window.location.hash).toBe('#/plans');
    expect(localStorage.getItem('tbc.session')).toBe('manager-layla');
    expect(localStorage.getItem('tbc.sampleLoaded')).not.toBeNull();
  });

  it('S-12 #2, #3: a wrong password keeps the email, clears the password and focuses it', async () => {
    renderApp();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your email and password.');
    expect(screen.getByLabelText('Email')).toHaveFocus();

    await userEvent.type(screen.getByLabelText('Email'), 'layla.manager@demo.example');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email or password is incorrect.')).toBeVisible();
    expect(screen.getByLabelText('Email')).toHaveValue('layla.manager@demo.example');
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.getByLabelText('Password')).toHaveFocus();
    expect(localStorage.getItem('tbc.session')).toBeNull();
  });

  it('S-12 #3, GR-4 #4: only the empty field is marked, and a repeated error is a new alert', async () => {
    renderApp();
    await userEvent.type(screen.getByLabelText('Email'), 'layla.manager@demo.example');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your email and password.');

    const first = screen.getByRole('alert');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert')).not.toBe(first);
  });

  it('GR-4 #2: after sign-in, focus moves to the new screen heading', async () => {
    renderApp();
    await userEvent.click(screen.getByRole('button', { name: 'Use Omar Saeed’s account' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    const heading = await screen.findByRole('heading', { level: 1, name: 'Awaiting decision' });
    expect(heading).toHaveFocus();
  });

  it('S-12 #5: signing out in another tab signs this tab out too', () => {
    localStorage.setItem('tbc.session', 'manager-layla');
    window.location.hash = '#/plans';
    renderApp();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('My plans');

    localStorage.removeItem('tbc.session');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'tbc.session' }));
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in');
  });

  it('S-20 #3, S-12 #5: the Approver sees no access on the manager list, and sign-out returns to sign-in', async () => {
    localStorage.setItem('tbc.session', 'approver-omar');
    window.location.hash = '#/plans';
    renderApp();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('You don’t have access to this page.');
    expect(screen.getByRole('link', { name: 'Back to Awaiting decision' })).toHaveAttribute('href', '#/approvals');

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in');
    expect(localStorage.getItem('tbc.session')).toBeNull();
  });
});

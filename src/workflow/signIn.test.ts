import { describe, expect, it } from 'vitest';
import type { DemoAccount, Person } from '../domain';
import { canOpenScreen, signIn, startScreenOf } from './signIn';

const layla: Person = { id: 'manager-layla', name: 'Layla Hassan', role: 'manager' };
const omar: Person = { id: 'approver-omar', name: 'Omar Saeed', role: 'approver' };
const accounts: DemoAccount[] = [
  { email: 'layla.manager@demo.example', password: 'Demo-Manager-2026', person: layla },
  { email: 'omar.approver@demo.example', password: 'Demo-Approver-2026', person: omar },
];

describe('signIn (A.5 #9)', () => {
  it('S-12 #1: the L&D Manager credentials sign in as Layla', () => {
    expect(signIn(accounts, 'layla.manager@demo.example', 'Demo-Manager-2026')).toEqual({ ok: true, person: layla });
  });

  it('S-20 #1: the Approver credentials sign in as Omar', () => {
    expect(signIn(accounts, 'omar.approver@demo.example', 'Demo-Approver-2026')).toEqual({ ok: true, person: omar });
  });

  it('S-12 #2, S-20 #2: a wrong password, a wrong email, or one account with the other password is incorrect', () => {
    expect(signIn(accounts, 'layla.manager@demo.example', 'wrong')).toEqual({ ok: false, reason: 'incorrect' });
    expect(signIn(accounts, 'nobody@demo.example', 'Demo-Manager-2026')).toEqual({ ok: false, reason: 'incorrect' });
    expect(signIn(accounts, 'omar.approver@demo.example', 'Demo-Manager-2026')).toEqual({ ok: false, reason: 'incorrect' });
  });

  it('A.5 #9: the password must match exactly, including case and spaces', () => {
    expect(signIn(accounts, 'layla.manager@demo.example', 'demo-manager-2026')).toEqual({ ok: false, reason: 'incorrect' });
    expect(signIn(accounts, 'layla.manager@demo.example', ' Demo-Manager-2026')).toEqual({ ok: false, reason: 'incorrect' });
  });

  it('A.5 #9: the email is trimmed and matched ignoring case', () => {
    expect(signIn(accounts, '  Layla.MANAGER@Demo.Example ', 'Demo-Manager-2026')).toEqual({ ok: true, person: layla });
  });

  it('S-12 #3: an empty email or password asks for both', () => {
    expect(signIn(accounts, '', 'Demo-Manager-2026')).toEqual({ ok: false, reason: 'empty' });
    expect(signIn(accounts, '   ', 'Demo-Manager-2026')).toEqual({ ok: false, reason: 'empty' });
    expect(signIn(accounts, 'layla.manager@demo.example', '')).toEqual({ ok: false, reason: 'empty' });
  });
});

describe('screens by role (A.5 #5, #8)', () => {
  it('A.5 #8: each role has its own start screen', () => {
    expect(startScreenOf('manager')).toBe('my-plans');
    expect(startScreenOf('approver')).toBe('awaiting-decision');
  });

  it('S-12 #8: the manager cannot open the Approver screen', () => {
    expect(canOpenScreen('manager', 'my-plans')).toBe(true);
    expect(canOpenScreen('manager', 'new-plan')).toBe(true);
    expect(canOpenScreen('manager', 'awaiting-decision')).toBe(false);
  });

  it('S-20 #3: the Approver cannot open the plan editor or the manager plan list', () => {
    expect(canOpenScreen('approver', 'awaiting-decision')).toBe(true);
    expect(canOpenScreen('approver', 'my-plans')).toBe(false);
    expect(canOpenScreen('approver', 'new-plan')).toBe(false);
  });
});

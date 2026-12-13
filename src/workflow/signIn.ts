// Signing in with a demo account, and which screens each role may open (Appendix A.5 #5, #8, #9).
import type { DemoAccount, Person, Role } from '../domain';

export type SignInResult = { ok: true; person: Person } | { ok: false; reason: 'empty' | 'incorrect' };

/**
 * A.5 #9: the email is trimmed and matched ignoring case; the password must match exactly.
 * S-12 #3: an empty email (after trimming) or an empty password is reported as 'empty'.
 */
export function signIn(accounts: readonly DemoAccount[], email: string, password: string): SignInResult {
  const wanted = email.trim().toLowerCase();
  if (wanted === '' || password === '') return { ok: false, reason: 'empty' };
  const account = accounts.find((candidate) => candidate.email.toLowerCase() === wanted);
  return account?.password === password ? { ok: true, person: account.person } : { ok: false, reason: 'incorrect' };
}

/** The role-specific screens. A plan's own page is checked per plan instead (A.5 #6). */
export type Screen = 'my-plans' | 'new-plan' | 'awaiting-decision' | 'decided';

const SCREEN_ROLE: Record<Screen, Role> = {
  'my-plans': 'manager',
  'new-plan': 'manager',
  'awaiting-decision': 'approver',
  decided: 'approver',
};

/** A.5 #8: the manager starts on their plan list, the Approver on "Awaiting decision". */
export function startScreenOf(role: Role): Screen {
  return role === 'manager' ? 'my-plans' : 'awaiting-decision';
}

/** A.5 #5: a screen belongs to one role; the other role sees "You don't have access to this page." */
export function canOpenScreen(role: Role, screen: Screen): boolean {
  return SCREEN_ROLE[screen] === role;
}

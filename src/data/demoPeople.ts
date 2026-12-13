// The demo people and accounts of Appendix A.5 #1.
import type { DemoAccount, Person } from '../domain';

export const DEMO_MANAGER: Person = { id: 'manager-layla', name: 'Layla Hassan', role: 'manager' };
export const DEMO_APPROVER: Person = { id: 'approver-omar', name: 'Omar Saeed', role: 'approver' };
/** Owns sample plans but has no sign-in. */
export const SECOND_MANAGER: Person = { id: 'manager-karim', name: 'Karim Nabil', role: 'manager' };

/**
 * PUBLIC DEMO CREDENTIALS, NOT SECRET (A.5 #2, DR-3). The single place in code for them; they are
 * also shown on the sign-in screen and listed in the README.
 */
export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { email: 'layla.manager@demo.example', password: 'Demo-Manager-2026', person: DEMO_MANAGER },
  { email: 'omar.approver@demo.example', password: 'Demo-Approver-2026', person: DEMO_APPROVER },
];

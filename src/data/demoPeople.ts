// The demo people of Appendix A.5 #1. Sign-in details (emails, passwords) are added in slice 3 (DR-3).
import type { Person } from '../domain';

export const DEMO_MANAGER: Person = { id: 'manager-layla', name: 'Layla Hassan', role: 'manager' };
export const DEMO_APPROVER: Person = { id: 'approver-omar', name: 'Omar Saeed', role: 'approver' };
/** Owns sample plans but has no sign-in. */
export const SECOND_MANAGER: Person = { id: 'manager-karim', name: 'Karim Nabil', role: 'manager' };

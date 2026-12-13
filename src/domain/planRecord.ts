// A saved plan, its status and its history (Appendix A.4), and the people who act on it (A.5).
// Types and pure checks only: the workflow layer applies the rules, the data layer stores the records.
import type { PlanInput } from './plan';

export const PLAN_STATUSES = ['draft', 'submitted', 'approved', 'returned'] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

/** A.4 #3: the actions a history entry can record. Saving does not add an entry. */
export const HISTORY_ACTIONS = ['created', 'submitted', 'returned', 'resubmitted', 'approved'] as const;
export type HistoryAction = (typeof HISTORY_ACTIONS)[number];

export type Role = 'manager' | 'approver';

export interface Person {
  id: string;
  name: string;
  role: Role;
}

export interface HistoryEntry {
  action: HistoryAction;
  actorId: string;
  /** The actor's name when the entry was made, so the history reads the same later. */
  actorName: string;
  /** UTC ISO 8601 timestamp (A.6 #6). */
  at: string;
  /** Only on a "returned" entry. */
  reason?: string;
}

export interface PlanRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  status: PlanStatus;
  /** The raw text of every field, exactly as typed, so a draft keeps its empty fields (S-6 #4). */
  input: PlanInput;
  /** Oldest first. Entries are never changed or removed (A.4 #4). */
  history: readonly HistoryEntry[];
  /** Goes up by one on every stored change, so a change made after a plan was opened is detected (A.4 #1). */
  version: number;
  createdAt: string;
  updatedAt: string;
  /** Latest submission or resubmission; null for a plan never submitted. */
  submittedAt: string | null;
  /** Latest approval or return while the plan is Approved or Returned; null otherwise. */
  decidedAt: string | null;
}

export function isPlanStatus(value: unknown): value is PlanStatus {
  return typeof value === 'string' && (PLAN_STATUSES as readonly string[]).includes(value);
}

export function isHistoryAction(value: unknown): value is HistoryAction {
  return typeof value === 'string' && (HISTORY_ACTIONS as readonly string[]).includes(value);
}

const UTC_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/** A.6 #6: exactly the form `Date.prototype.toISOString` gives, for a real date. */
export function isUtcTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !UTC_ISO.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString() === value;
}

// Plan status changes and history (Appendix A.4). Pure: given a plan, an action, who acts and when,
// it returns the next plan or why the action is refused. Storage is the caller's job.
import {
  evaluatePlan,
  validateReturnReason,
  type HistoryAction,
  type HistoryEntry,
  type Person,
  type PlanInput,
  type PlanRecord,
  type PlanStatus,
  type Role,
} from '../domain';

export type PlanAction = 'save' | 'submit' | 'resubmit' | 'approve' | 'return' | 'delete';

/**
 * not-allowed: this person may not take this action on this plan (role or owner, A.4 #2).
 * wrong-status: the action is not in the A.4 table for the plan's status (A.4 #1).
 * invalid-plan: the input cannot be saved (A.3 #4) or submitted (A.3 #5).
 * reason-invalid: a return reason outside 10 to 500 characters (A.3).
 */
export type Refusal = 'not-allowed' | 'wrong-status' | 'invalid-plan' | 'reason-invalid';

interface Transition {
  from: readonly PlanStatus[];
  who: Role;
  /** The new status; "same" keeps it; null removes the plan. */
  to: PlanStatus | 'same' | null;
  /** The history entry the change adds (A.4 #3); saving adds none. */
  entry: HistoryAction | null;
}

/** Appendix A.4, row by row. "(new) → Save → Draft" is createPlan below. */
export const TRANSITIONS: Readonly<Record<PlanAction, Transition>> = {
  save: { from: ['draft', 'returned'], who: 'manager', to: 'same', entry: null },
  submit: { from: ['draft'], who: 'manager', to: 'submitted', entry: 'submitted' },
  delete: { from: ['draft'], who: 'manager', to: null, entry: null },
  approve: { from: ['submitted'], who: 'approver', to: 'approved', entry: 'approved' },
  return: { from: ['submitted'], who: 'approver', to: 'returned', entry: 'returned' },
  resubmit: { from: ['returned'], who: 'manager', to: 'submitted', entry: 'resubmitted' },
};

export interface ActionRequest {
  action: PlanAction;
  actor: Person;
  now: Date;
  /** For save, submit and resubmit: the fields as they are now, unsaved changes included (S-7 #6). */
  input?: PlanInput | undefined;
  /** For return. */
  reason?: string | undefined;
}

export type TransitionResult = { ok: true; plan: PlanRecord | null } | { ok: false; refusal: Refusal };
export type CreateResult = { ok: true; plan: PlanRecord } | { ok: false; refusal: Refusal };

const refuse = (refusal: Refusal) => ({ ok: false as const, refusal });

function entry(action: HistoryAction, actor: Person, at: string, reason?: string): HistoryEntry {
  return reason === undefined
    ? { action, actorId: actor.id, actorName: actor.name, at }
    : { action, actorId: actor.id, actorName: actor.name, at, reason };
}

/** A.4 "(new) → Save → Draft": a new plan with one "Created" entry. */
export function createPlan(args: { id: string; owner: Person; input: PlanInput; now: Date }): CreateResult {
  const { id, owner, input, now } = args;
  if (owner.role !== 'manager') return refuse('not-allowed');
  if (!evaluatePlan(input).canSaveDraft) return refuse('invalid-plan');
  const at = now.toISOString();
  return {
    ok: true,
    plan: {
      id,
      ownerId: owner.id,
      ownerName: owner.name,
      status: 'draft',
      input: structuredClone(input),
      history: [entry('created', owner, at)],
      version: 1,
      createdAt: at,
      updatedAt: at,
      submittedAt: null,
      decidedAt: null,
    },
  };
}

/** Applies one A.4 action. Never changes `plan` or its history entries (A.4 #4). */
export function applyAction(plan: PlanRecord, request: ActionRequest): TransitionResult {
  const { action, actor, now } = request;
  const rule = TRANSITIONS[action];

  if (actor.role !== rule.who) return refuse('not-allowed');
  // A.4 #2: a manager acts only on their own plans.
  if (actor.role === 'manager' && plan.ownerId !== actor.id) return refuse('not-allowed');
  if (!rule.from.includes(plan.status)) return refuse('wrong-status');
  if (rule.to === null) return { ok: true, plan: null };

  // Only the manager's own actions may change the fields (A.4 #2); a decision never does (S-16 #3).
  const takesInput = action === 'save' || action === 'submit' || action === 'resubmit';
  const input = (takesInput ? request.input : undefined) ?? plan.input;
  if (action === 'save' && !evaluatePlan(input).canSaveDraft) return refuse('invalid-plan');
  if ((action === 'submit' || action === 'resubmit') && !evaluatePlan(input).canSubmit) return refuse('invalid-plan');

  let reason: string | undefined;
  if (action === 'return') {
    const checked = validateReturnReason(request.reason ?? '');
    if (checked.status !== 'valid') return refuse('reason-invalid');
    reason = checked.value;
  }

  const at = now.toISOString();
  const status = rule.to === 'same' ? plan.status : rule.to;
  const history = rule.entry === null ? [...plan.history] : [...plan.history, entry(rule.entry, actor, at, reason)];

  return {
    ok: true,
    plan: {
      ...plan,
      status,
      input: structuredClone(input),
      history,
      updatedAt: at,
      submittedAt: rule.entry === 'submitted' || rule.entry === 'resubmitted' ? at : plan.submittedAt,
      decidedAt: rule.entry === 'approved' || rule.entry === 'returned' ? at : status === 'submitted' ? null : plan.decidedAt,
    },
  };
}

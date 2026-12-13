import type { PlanRecord } from '../../domain';
import type { ServiceResult } from '../../workflow';
import type { ActionOutcome } from './plan-editor/PlanEditor';

/** A failed save or submit: storage trouble (S-6 #8), or the plan changed after it was opened (S-6 #9, A.4 #1). */
export function outcomeOf(result: ServiceResult<PlanRecord>, onSaved: (plan: PlanRecord) => void): ActionOutcome {
  if (result.ok) {
    return {
      ok: true,
      after: () => {
        onSaved(result.value);
      },
    };
  }
  const { error } = result;
  if (error.kind === 'storage-unavailable') return { ok: false, problem: 'storage' };
  // A rule the editor did not catch: not a change made elsewhere, so the user is not told to reload.
  if (error.kind === 'refused' && (error.refusal === 'invalid-plan' || error.refusal === 'reason-invalid')) {
    return { ok: false, problem: 'invalid' };
  }
  return { ok: false, problem: 'conflict' };
}

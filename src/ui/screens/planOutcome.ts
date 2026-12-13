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
  return { ok: false, problem: result.error.kind === 'storage-unavailable' ? 'storage' : 'conflict' };
}

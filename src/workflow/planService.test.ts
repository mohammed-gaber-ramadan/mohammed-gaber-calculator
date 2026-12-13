import { describe, expect, it } from 'vitest';
import { createPlanService } from './planService';
import { MemoryRepository } from '../test/memoryRepository';
import { approver, manager, otherManager, planRecord, T1 } from '../test/fixtures';
import { planE } from '../test/planE';

function setup(plans = [planRecord('draft'), planRecord('submitted', { id: 'sub-1' })]) {
  const repository = new MemoryRepository(plans);
  let n = 0;
  const service = createPlanService({ repository, now: () => T1, newId: () => `new-${++n}` });
  return { repository, service };
}

describe('plan service', () => {
  it('S-6 #1: creating a plan stores it as a Draft for its manager', async () => {
    const { service, repository } = setup([]);
    const result = await service.create(manager, planE());
    expect(result.ok).toBe(true);
    expect(repository.plans.get('new-1')?.status).toBe('draft');
  });

  it('S-6 #2: a saved draft reads back exactly as saved', async () => {
    const { service } = setup([]);
    const input = planE({ budget: '', courses: [{ name: 'A', costPerLearner: '', learners: '3' }] });
    const created = await service.create(manager, input);
    if (!created.ok) throw new Error('create failed');
    const opened = await service.open(manager, created.value.id);
    expect(opened.ok && opened.value.input).toEqual(input);
  });

  it('S-6 #8: when storage fails, the save reports storage-unavailable', async () => {
    const { service, repository } = setup();
    repository.unavailable = true;
    const result = await service.save(manager, 'plan-1', 1, planE());
    expect(result).toEqual({ ok: false, error: { kind: 'storage-unavailable', reason: 'write-failed' } });
  });

  it('A.4 #1, S-17 #3: approving a plan that changed after it was opened is refused and nothing changes', async () => {
    const { service, repository } = setup();
    // Opened at version 1; meanwhile it was returned and resubmitted (version 3).
    repository.plans.set('sub-1', { ...planRecord('submitted', { id: 'sub-1' }), version: 3 });
    const result = await service.approve(approver, 'sub-1', 1);
    expect(result).toEqual({ ok: false, error: { kind: 'conflict' } });
    expect(repository.plans.get('sub-1')?.status).toBe('submitted');
  });

  it('S-18 #6: returning a plan that is no longer Submitted is refused', async () => {
    const { service, repository } = setup([planRecord('approved', { id: 'sub-1' })]);
    const result = await service.returnPlan(approver, 'sub-1', 1, 'Please reduce the learners');
    expect(result).toEqual({ ok: false, error: { kind: 'refused', refusal: 'wrong-status' } });
    expect(repository.plans.get('sub-1')?.status).toBe('approved');
  });

  it('S-17 #1: approving bumps the version and records the Approver', async () => {
    const { service } = setup();
    const result = await service.approve(approver, 'sub-1', 1);
    expect(result.ok && result.value.status).toBe('approved');
    expect(result.ok && result.value.version).toBe(2);
    expect(result.ok && result.value.history.at(-1)?.actorId).toBe(approver.id);
  });

  it('S-7 #1, S-11 #3: submit sends a Draft to Submitted, and a Returned plan through "Resubmitted"', async () => {
    const { service } = setup([planRecord('draft'), planRecord('returned', { id: 'ret-1' })]);
    const draft = await service.submit(manager, 'plan-1', 1);
    expect(draft.ok && draft.value.history.at(-1)?.action).toBe('submitted');
    const returned = await service.submit(manager, 'ret-1', 1);
    expect(returned.ok && returned.value.status).toBe('submitted');
    expect(returned.ok && returned.value.history.at(-1)?.action).toBe('resubmitted');
  });

  it('S-7 #5: a Submitted plan cannot be saved, submitted or deleted', async () => {
    const { service } = setup([planRecord('submitted')]);
    for (const result of [
      await service.save(manager, 'plan-1', 1, planE()),
      await service.submit(manager, 'plan-1', 1),
      await service.deleteDraft(manager, 'plan-1', 1),
    ]) {
      expect(result).toEqual({ ok: false, error: { kind: 'refused', refusal: 'wrong-status' } });
    }
  });

  it('S-8 #1, #3: deleting a draft removes it, and its address is then "not found"', async () => {
    const { service, repository } = setup();
    expect((await service.deleteDraft(manager, 'plan-1', 1)).ok).toBe(true);
    expect(repository.plans.has('plan-1')).toBe(false);
    expect(await service.open(manager, 'plan-1')).toEqual({ ok: false, error: { kind: 'not-found' } });
  });

  it('A.5 #6, S-12 #7: another manager\'s plan is "not found", for reading and for every action', async () => {
    const { service } = setup();
    expect(await service.open(otherManager, 'plan-1')).toEqual({ ok: false, error: { kind: 'not-found' } });
    expect(await service.save(otherManager, 'plan-1', 1, planE())).toEqual({ ok: false, error: { kind: 'not-found' } });
    expect(await service.deleteDraft(otherManager, 'plan-1', 1)).toEqual({ ok: false, error: { kind: 'not-found' } });
  });

  it('S-20 #4: the Approver cannot open or act on a Draft', async () => {
    const { service } = setup();
    expect(await service.open(approver, 'plan-1')).toEqual({ ok: false, error: { kind: 'not-found' } });
    expect(await service.approve(approver, 'plan-1', 1)).toEqual({ ok: false, error: { kind: 'not-found' } });
  });

  it('S-9 #5, S-15 #4: listFor returns only what the person may see', async () => {
    const { service } = setup([
      planRecord('draft'),
      planRecord('submitted', { id: 'p2' }),
      planRecord('draft', { id: 'p3', owner: otherManager }),
      planRecord('submitted', { id: 'p4', owner: otherManager }),
    ]);
    const forManager = await service.listFor(manager);
    expect(forManager.ok && forManager.value.plans.map((p) => p.id).sort()).toEqual(['p2', 'plan-1']);
    const forApprover = await service.listFor(approver);
    expect(forApprover.ok && forApprover.value.plans.map((p) => p.id).sort()).toEqual(['p2', 'p4']);
  });

  it('S-6 #3: an invalid new plan is refused and nothing is stored', async () => {
    const { service, repository } = setup([]);
    expect(await service.create(manager, planE({ name: '' }))).toEqual({
      ok: false,
      error: { kind: 'refused', refusal: 'invalid-plan' },
    });
    expect(repository.plans.size).toBe(0);
  });

  it('S-11 #2: saving a Returned plan keeps it Returned', async () => {
    const { service } = setup([planRecord('returned')]);
    const result = await service.save(manager, 'plan-1', 1, planE({ budget: '50,000' }));
    expect(result.ok && result.value.status).toBe('returned');
  });

  it('reports a storage failure when listing', async () => {
    const { service, repository } = setup();
    repository.unavailable = true;
    expect((await service.listFor(manager)).ok).toBe(false);
  });
});

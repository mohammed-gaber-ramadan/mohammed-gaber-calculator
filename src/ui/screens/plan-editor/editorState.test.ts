import { describe, expect, it } from 'vitest';
import { newPlanInput } from '../../../domain';
import { planE } from '../../../test/planE';
import { blockingFields, editorReducer, initialEditorState } from './editorState';

describe('editor state: saving and submitting show every message (A.3 #2)', () => {
  it('S-6 #3: a draft with no plan name cannot be saved; only the name blocks it', () => {
    expect(blockingFields(initialEditorState(newPlanInput()), 'save')).toEqual(['name']);
  });

  it('S-6 #4: a named draft with empty fields can be saved', () => {
    expect(blockingFields(initialEditorState({ ...newPlanInput(), name: 'Sales onboarding' }), 'save')).toEqual([]);
  });

  it('S-6 #5: an invalid value blocks saving, and every invalid field is listed in screen order', () => {
    const input = planE({ budget: 'abc' });
    const courseA = input.courses[0];
    if (!courseA) throw new Error('Plan E has courses');
    input.courses[0] = { ...courseA, learners: '26' };
    expect(blockingFields(initialEditorState(input), 'save')).toEqual(['budget', 'course-0-learners']);
  });

  it('S-7 #3: submitting also needs every empty field and a budget; the first is the plan name', () => {
    const fields = blockingFields(initialEditorState(newPlanInput()), 'submit');
    expect(fields).toEqual([
      'name',
      'periodStart',
      'periodEnd',
      'teamSize',
      'budget',
      'course-0-name',
      'course-0-costPerLearner',
      'course-0-learners',
    ]);
  });

  it('S-7 #4: a complete plan with a budget has nothing blocking it', () => {
    const input = { ...planE({ budget: '40,000' }), periodStart: '2027-01-01', periodEnd: '2027-03-31' };
    expect(blockingFields(initialEditorState(input), 'submit')).toEqual([]);
  });

  it('A.3 #2: showFields shows the messages of every listed field at once', () => {
    const state = editorReducer(initialEditorState(newPlanInput()), { type: 'showFields', fields: ['name', 'budget'] });
    expect([...state.shown]).toEqual(['name', 'budget']);
  });
});

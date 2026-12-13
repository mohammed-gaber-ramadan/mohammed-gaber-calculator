import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../i18n/LanguageProvider';
import { editorReducer, initialEditorState } from './editorState';
import { ANNOUNCE_DELAY_MS, PlanEditor } from './PlanEditor';

function renderEditor() {
  render(
    <LanguageProvider>
      <PlanEditor heading="New plan" />
    </LanguageProvider>,
  );
}

const course = (number: number) => screen.getByRole('group', { name: `Course ${number}` });
const announcement = () => screen.getByTestId('budget-announcement');
const spoken = () => announcement().textContent.replace(/\s/g, ' ');
const settle = () => new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS + 200));

async function typePlanE(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Team size'), '25');
  await user.type(within(course(1)).getByLabelText('Course name'), 'Leadership Essentials');
  await user.type(within(course(1)).getByLabelText('Cost per learner (SAR)'), '1200');
  await user.type(within(course(1)).getByLabelText('Learners'), '25');
  await user.click(screen.getByRole('button', { name: 'Add course' }));
  await user.type(within(course(2)).getByLabelText('Course name'), 'Excel for Analysts');
  await user.type(within(course(2)).getByLabelText('Cost per learner (SAR)'), '800');
  await user.type(within(course(2)).getByLabelText('Learners'), '10');
}

describe('PlanEditor', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
  });

  it('S-2 #1, #4: a new plan has one empty course whose remove control is disabled', () => {
    renderEditor();
    expect(screen.getAllByTestId('course-row')).toHaveLength(1);
    expect(within(course(1)).getByLabelText('Course name')).toHaveValue('');
    expect(within(course(1)).getByRole('button', { name: 'Remove course 1' })).toBeDisabled();
  });

  it('S-2 #2: adding a course moves focus to its name; removing moves focus to the next row or to Add', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Add course' }));
    expect(within(course(2)).getByLabelText('Course name')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Add course' }));

    await user.click(within(course(1)).getByRole('button', { name: 'Remove course 1' }));
    expect(screen.getAllByTestId('course-row')).toHaveLength(2);
    expect(within(course(1)).getByLabelText('Course name')).toHaveFocus();

    await user.click(within(course(2)).getByRole('button', { name: 'Remove course 2' }));
    expect(screen.getByRole('button', { name: 'Add course' })).toHaveFocus();
  });

  it('A.3 #2: a message appears when the field is left, then updates as the user types', async () => {
    const user = userEvent.setup();
    renderEditor();
    const teamSize = screen.getByLabelText('Team size');
    await user.type(teamSize, 'abc');
    expect(teamSize).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByTestId('total-cost')).toHaveTextContent('—');
    // A.3 #3: no "highlighted fields" notice while nothing is highlighted yet.
    expect(screen.queryByText('Fix the highlighted fields to see the results.')).toBeNull();

    await user.tab();
    expect(teamSize).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Fix the highlighted fields to see the results.')).toBeInTheDocument();
    expect(teamSize).toHaveAccessibleDescription('Team size must be a whole number from 1 to 100,000.');

    await user.clear(teamSize);
    await user.type(teamSize, '30');
    expect(teamSize).toHaveAttribute('aria-invalid', 'false');
  });

  it('S-1 #11, A.3 #2: lowering the team size shows the learners message on a course that has learners, unleft', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.type(within(course(1)).getByLabelText('Learners'), '25');
    await user.type(screen.getByLabelText('Team size'), '20');
    expect(within(course(1)).getByLabelText('Learners')).toHaveAccessibleDescription(
      'Learners must be a whole number from 1 to 20 (the team size).',
    );
  });

  it('A.3: with no valid team size, the learners message names 100,000 without "(the team size)"', async () => {
    const user = userEvent.setup();
    renderEditor();
    const learners = within(course(1)).getByLabelText('Learners');
    await user.type(learners, '200000');
    await user.tab();
    expect(learners).toHaveAccessibleDescription('Learners must be a whole number from 1 to 100,000.');

    await user.type(screen.getByLabelText('Team size'), '25');
    expect(learners).toHaveAccessibleDescription('Learners must be a whole number from 1 to 25 (the team size).');
  });

  it('S-5 #6: the status region changes once when the plan goes over budget and once when it comes back', async () => {
    const user = userEvent.setup();
    renderEditor();
    await typePlanE(user);
    const budget = screen.getByLabelText('Budget (SAR)');
    // Typing 40000 passes through 4 (over budget); only the settled state counts, and within budget
    // from the start is not announced.
    await user.type(budget, '40000');
    await settle();
    expect(announcement()).toBeEmptyDOMElement();

    await user.clear(budget);
    await user.type(budget, '30000');
    await waitFor(() => {
      expect(spoken()).toBe('Over budget by SAR 8,000.00 (26.7%)');
    });

    // Still over budget with a different overspend: the announcement does not change.
    await user.type(within(course(2)).getByLabelText('Learners'), '{Backspace}{Backspace}9');
    await settle();
    expect(spoken()).toBe('Over budget by SAR 8,000.00 (26.7%)');

    await user.clear(budget);
    await user.type(budget, '38000');
    await waitFor(() => {
      expect(announcement()).toHaveTextContent('The plan is within budget.');
    });
  });
});

describe('editorReducer', () => {
  it('S-1 #12: leaving a number field tidies it; text fields are kept exactly as typed', () => {
    let state = initialEditorState();
    const key = state.courseKeys[0] ?? 0;
    state = editorReducer(state, { type: 'setCourseField', key, field: 'costPerLearner', value: '١٢٠٠' });
    state = editorReducer(state, { type: 'leaveField', field: `course-${key}-costPerLearner` });
    expect(state.input.courses[0]?.costPerLearner).toBe('1,200');

    state = editorReducer(state, { type: 'setPlanField', field: 'name', value: '  <b>Plan</b> ' });
    state = editorReducer(state, { type: 'leaveField', field: 'name' });
    expect(state.input.name).toBe('  <b>Plan</b> ');

    state = editorReducer(state, { type: 'setPlanField', field: 'budget', value: '٤٠٠٠٠' });
    state = editorReducer(state, { type: 'leaveField', field: 'budget' });
    expect(state.input.budget).toBe('40,000');
  });

  it('S-1 #13: a currency change shows the messages of amounts that hold a value', () => {
    let state = initialEditorState();
    const key = state.courseKeys[0] ?? 0;
    state = editorReducer(state, { type: 'setCourseField', key, field: 'costPerLearner', value: '12.345' });
    state = editorReducer(state, { type: 'setPlanField', field: 'budget', value: '100' });
    state = editorReducer(state, { type: 'setCurrency', currency: 'KWD' });
    expect(state.shown).toEqual(new Set([`course-${key}-costPerLearner`, 'budget']));
    expect(state.input.courses[0]?.costPerLearner).toBe('12.345');
  });

  it('A.3 #2: leaving an untouched field shows no message; leaving a changed one does', () => {
    let state = initialEditorState();
    state = editorReducer(state, { type: 'leaveField', field: 'teamSize' });
    expect(state.shown.size).toBe(0);
    state = editorReducer(state, { type: 'setPlanField', field: 'teamSize', value: '' });
    state = editorReducer(state, { type: 'leaveField', field: 'teamSize' });
    expect(state.shown).toEqual(new Set(['teamSize']));
  });

  it('S-2 #4, #5: never fewer than 1 or more than 50 courses', () => {
    let state = initialEditorState();
    const only = state.courseKeys[0] ?? 0;
    expect(editorReducer(state, { type: 'removeCourse', key: only })).toBe(state);
    for (let i = 0; i < 60; i += 1) state = editorReducer(state, { type: 'addCourse' });
    expect(state.input.courses).toHaveLength(50);
    expect(new Set(state.courseKeys).size).toBe(50);
    expect(editorReducer(state, { type: 'removeCourse', key: 999 })).toBe(state);
  });
});

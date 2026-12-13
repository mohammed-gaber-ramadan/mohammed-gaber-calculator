// The plan editor's state: the raw text of every field (PlanInput), a stable key per course row,
// and which fields show their message (A.3 #2: after the user changes the field and leaves it, or at
// once for an error caused by another field on a field that already holds a value).
import {
  evaluatePlan,
  MAX_COURSES,
  newPlanInput,
  type CourseInput,
  type Currency,
  type FieldState,
  type PlanInput,
} from '../../../domain';
import { formatInputNumber } from '../../format';

export type PlanFieldId = 'name' | 'periodStart' | 'periodEnd' | 'teamSize' | 'budget';
export type CourseFieldId = keyof CourseInput;
export type FieldId = PlanFieldId | `course-${number}-${CourseFieldId}`;

export interface EditorState {
  input: PlanInput;
  /** One stable key per course row, in the same order as input.courses. */
  courseKeys: number[];
  nextKey: number;
  /** Fields the user has changed. Tabbing through an untouched field shows no message. */
  edited: ReadonlySet<FieldId>;
  /** Fields whose message is shown. */
  shown: ReadonlySet<FieldId>;
}

export type EditorAction =
  | { type: 'setPlanField'; field: PlanFieldId; value: string }
  | { type: 'setCurrency'; currency: Currency }
  | { type: 'setCourseField'; key: number; field: CourseFieldId; value: string }
  | { type: 'leaveField'; field: FieldId }
  | { type: 'addCourse' }
  | { type: 'removeCourse'; key: number }
  /** A.3 #2: saving or submitting shows every message at once. */
  | { type: 'showFields'; fields: FieldId[] };

/**
 * The fields that block saving (A.3 #4: an invalid value, or no plan name) or submitting (A.3 #5:
 * anything not valid), in screen order, so focus can go to the first one (S-7 #3, GR-4 #4).
 */
export function blockingFields(state: EditorState, mode: 'save' | 'submit'): FieldId[] {
  const { fields } = evaluatePlan(state.input);
  const blocks = (fieldState: FieldState<unknown>) =>
    mode === 'submit' ? fieldState.status !== 'valid' : fieldState.status === 'invalid';
  const ids: FieldId[] = [];
  if (fields.name.status !== 'valid') ids.push('name');
  for (const field of ['periodStart', 'periodEnd', 'teamSize', 'budget'] as const) {
    if (blocks(fields[field])) ids.push(field);
  }
  state.courseKeys.forEach((key, index) => {
    const course = fields.courses[index];
    if (!course) return;
    for (const field of ['name', 'costPerLearner', 'learners'] as const) {
      if (blocks(course[field])) ids.push(courseFieldId(key, field));
    }
  });
  return ids;
}

export const courseFieldId = (key: number, field: CourseFieldId): FieldId => `course-${key}-${field}`;

const NUMBER_FIELDS = new Set<string>(['teamSize', 'budget', 'costPerLearner', 'learners']);

export function initialEditorState(input: PlanInput = newPlanInput()): EditorState {
  return {
    input,
    courseKeys: input.courses.map((_, index) => index),
    nextKey: input.courses.length,
    edited: new Set(),
    shown: new Set(),
  };
}

const hasValue = (text: string) => text.trim() !== '';

function withAdded(set: ReadonlySet<FieldId>, ids: FieldId[]): ReadonlySet<FieldId> {
  if (ids.every((id) => set.has(id))) return set;
  return new Set([...set, ...ids]);
}

function updateCourse(state: EditorState, key: number, change: (course: CourseInput) => CourseInput): EditorState {
  const index = state.courseKeys.indexOf(key);
  if (index < 0) return state;
  const courses = state.input.courses.map((course, i) => (i === index ? change(course) : course));
  return { ...state, input: { ...state.input, courses } };
}

/** Learners depend on the team size; amounts depend on the currency's decimal places. */
function dependentsWithValues(state: EditorState, field: CourseFieldId): FieldId[] {
  return state.courseKeys
    .filter((_, index) => hasValue(state.input.courses[index]?.[field] ?? ''))
    .map((key) => courseFieldId(key, field));
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'setPlanField': {
      const next = {
        ...state,
        input: { ...state.input, [action.field]: action.value },
        edited: withAdded(state.edited, [action.field]),
      };
      // S-1 #11: a new team size shows the learners message on every course that has learners.
      if (action.field === 'teamSize') {
        return { ...next, shown: withAdded(state.shown, dependentsWithValues(state, 'learners')) };
      }
      // A.3: a new start date checks an end date already chosen.
      if (action.field === 'periodStart' && hasValue(state.input.periodEnd)) {
        return { ...next, shown: withAdded(state.shown, ['periodEnd']) };
      }
      return next;
    }
    case 'setCurrency': {
      // S-1 #13: amounts already entered are checked against the new currency's decimal places at once.
      const amounts = dependentsWithValues(state, 'costPerLearner');
      if (hasValue(state.input.budget)) amounts.push('budget');
      return { ...state, input: { ...state.input, currency: action.currency }, shown: withAdded(state.shown, amounts) };
    }
    case 'setCourseField':
      return {
        ...updateCourse(state, action.key, (course) => ({ ...course, [action.field]: action.value })),
        edited: withAdded(state.edited, [courseFieldId(action.key, action.field)]),
      };
    case 'leaveField':
      return leaveField(state, action.field);
    case 'addCourse': {
      if (state.input.courses.length >= MAX_COURSES) return state;
      return {
        ...state,
        input: { ...state.input, courses: [...state.input.courses, { name: '', costPerLearner: '', learners: '' }] },
        courseKeys: [...state.courseKeys, state.nextKey],
        nextKey: state.nextKey + 1,
      };
    }
    case 'showFields':
      return { ...state, shown: withAdded(state.shown, action.fields) };
    case 'removeCourse': {
      const index = state.courseKeys.indexOf(action.key);
      // S-2 #4: a plan keeps at least one course.
      if (index < 0 || state.input.courses.length <= 1) return state;
      return {
        ...state,
        input: { ...state.input, courses: state.input.courses.filter((_, i) => i !== index) },
        courseKeys: state.courseKeys.filter((key) => key !== action.key),
      };
    }
  }
}

/** S-1 #12: a number field is tidied when the user leaves it ("١٢٠٠" → "1,200"); once changed, its message shows from now on. */
function leaveField(state: EditorState, field: FieldId): EditorState {
  // Leaving a field the user never changed does nothing: no message (one appearing there would move
  // the controls below it, and a click on one of them would miss), and the text is not rewritten.
  if (!state.edited.has(field)) return state;
  const shown = withAdded(state.shown, [field]);
  const course = /^course-(\d+)-(\w+)$/.exec(field);
  if (course) {
    const key = Number(course[1]);
    const name = course[2] as CourseFieldId;
    const tidied = NUMBER_FIELDS.has(name)
      ? updateCourse(state, key, (c) => ({ ...c, [name]: formatInputNumber(c[name]) }))
      : state;
    return { ...tidied, shown };
  }
  const planField = field as PlanFieldId;
  if (!NUMBER_FIELDS.has(planField)) return { ...state, shown };
  return { ...state, input: { ...state.input, [planField]: formatInputNumber(state.input[planField]) }, shown };
}

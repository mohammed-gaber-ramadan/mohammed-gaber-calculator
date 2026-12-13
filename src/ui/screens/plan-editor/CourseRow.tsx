import type { CourseFields, CourseInput, Currency } from '../../../domain';
import { fieldMessage } from '../../fieldMessages';
import { formatAmount } from '../../format';
import { fillText } from '../../i18n/fill';
import { useLanguage } from '../../i18n/LanguageContext';
import type { CourseFieldId, FieldId } from './editorState';
import { courseFieldId } from './editorState';
import { Field } from './Field';

interface CourseRowProps {
  courseKey: number;
  number: number;
  course: CourseInput;
  fields: CourseFields;
  cost: bigint | null;
  currency: Currency;
  /** Whether a valid team size is entered; it sets the learners message (A.3). */
  teamSizeKnown: boolean;
  canRemove: boolean;
  shown: ReadonlySet<FieldId>;
  domId: (field: FieldId) => string;
  onChange: (field: CourseFieldId, value: string) => void;
  onLeave: (field: FieldId) => void;
  onRemove: () => void;
}

/** One course: name, cost per learner, learners and the course cost (S-1, S-2). A card below 768 px (GR-2 #2). */
export function CourseRow({
  courseKey,
  number,
  course,
  fields,
  cost,
  currency,
  teamSizeKnown,
  canRemove,
  shown,
  domId,
  onChange,
  onLeave,
  onRemove,
}: CourseRowProps) {
  const { t, language } = useLanguage();
  const id = (field: CourseFieldId) => courseFieldId(courseKey, field);
  const messageOf = (field: CourseFieldId): string | null => {
    const state = fields[field];
    if (state.status === 'valid' || !shown.has(id(field))) return null;
    return fieldMessage(state.error, t, language, 'courseName', teamSizeKnown);
  };
  const legend = fillText(t('courseLegend'), { number: String(number) });
  const name = course.name.trim();
  // The course name is user text: it goes into the accessible name as text, never as markup (S-2 #8).
  const removeLabel = name
    ? fillText(t('removeNamedCourse'), { number: String(number), name })
    : fillText(t('removeCourse'), { number: String(number) });

  return (
    <fieldset className="course-row" data-testid="course-row">
      <legend className="course-row__legend">{legend}</legend>
      {/* S-2 #4: disabled while the plan has only one course. Icon only; its name says which course. */}
      <button
        type="button"
        className="icon-button course-row__remove"
        aria-label={removeLabel}
        title={removeLabel}
        disabled={!canRemove}
        onClick={onRemove}
      >
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <div className="course-row__fields">
        <Field
          id={domId(id('name'))}
          label={t('courseNameLabel')}
          kind="text"
          value={course.name}
          message={messageOf('name')}
          onChange={(value) => {
            onChange('name', value);
          }}
          onBlur={() => {
            onLeave(id('name'));
          }}
        />
        <Field
          id={domId(id('costPerLearner'))}
          label={fillText(t('costPerLearnerLabel'), { currency })}
          kind="amount"
          value={course.costPerLearner}
          message={messageOf('costPerLearner')}
          onChange={(value) => {
            onChange('costPerLearner', value);
          }}
          onBlur={() => {
            onLeave(id('costPerLearner'));
          }}
        />
        <Field
          id={domId(id('learners'))}
          label={t('learnersLabel')}
          kind="whole"
          value={course.learners}
          message={messageOf('learners')}
          onChange={(value) => {
            onChange('learners', value);
          }}
          onBlur={() => {
            onLeave(id('learners'));
          }}
        />
      </div>
      <p className="course-row__cost">
        <span className="course-row__cost-label">{t('courseCostLabel')}</span>{' '}
        <bdi className="figure" data-testid="course-cost">
          {cost === null ? t('noValue') : formatAmount(cost, currency, language)}
        </bdi>
      </p>
    </fieldset>
  );
}

// Checks a value read from storage, field by field, before the app uses it (GR-6 #5).
// Returns a new object built only from known fields, or null if anything is wrong.
import {
  isCurrency,
  isHistoryAction,
  isPlanStatus,
  isUtcTimestamp,
  MAX_COURSES,
  type CourseInput,
  type HistoryAction,
  type HistoryEntry,
  type PlanStatus,
  type PlanInput,
  type PlanRecord,
} from '../domain';

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string';
const isId = (value: unknown): value is string => isText(value) && value.length > 0 && value.length <= 200;

function parseCourse(value: unknown): CourseInput | null {
  if (!isObject(value)) return null;
  const { name, costPerLearner, learners } = value;
  if (!isText(name) || !isText(costPerLearner) || !isText(learners)) return null;
  return { name, costPerLearner, learners };
}

function parseInput(value: unknown): PlanInput | null {
  if (!isObject(value)) return null;
  const { name, currency, teamSize, budget, courses } = value;
  if (!isText(name) || !isText(teamSize) || !isText(budget)) return null;
  // A.3 period dates. A plan saved before they existed holds `period` text instead: its dates start
  // empty, as a draft's may, and nothing else of it is lost.
  const legacy = value.periodStart === undefined && value.periodEnd === undefined && isText(value.period);
  const periodStart = legacy ? '' : value.periodStart;
  const periodEnd = legacy ? '' : value.periodEnd;
  if (!isText(periodStart) || !isText(periodEnd)) return null;
  if (!isText(currency) || !isCurrency(currency)) return null;
  if (!Array.isArray(courses) || courses.length > MAX_COURSES) return null;
  const parsed = courses.map(parseCourse);
  if (parsed.some((c) => c === null)) return null;
  return { name, periodStart, periodEnd, currency, teamSize, budget, courses: parsed as CourseInput[] };
}

function parseEntry(value: unknown): HistoryEntry | null {
  if (!isObject(value)) return null;
  const { action, actorId, actorName, at, reason } = value;
  if (!isHistoryAction(action) || !isId(actorId) || !isText(actorName) || !isUtcTimestamp(at)) return null;
  if (action === 'returned') return isText(reason) ? { action, actorId, actorName, at, reason } : null;
  return reason === undefined ? { action, actorId, actorName, at } : null;
}

/** The history action each status must end with (A.4 #3). */
const LAST_ACTIONS: Record<PlanStatus, readonly HistoryAction[]> = {
  draft: ['created'],
  submitted: ['submitted', 'resubmitted'],
  approved: ['approved'],
  returned: ['returned'],
};

const isOptionalTimestamp =(value: unknown): value is string | null => value === null || isUtcTimestamp(value);

export function parsePlanRecord(value: unknown): PlanRecord | null {
  if (!isObject(value)) return null;
  const { id, ownerId, ownerName, status, version, createdAt, updatedAt, submittedAt, decidedAt } = value;
  if (!isId(id) || !isId(ownerId) || !isText(ownerName) || !isPlanStatus(status)) return null;
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) return null;
  if (!isUtcTimestamp(createdAt) || !isUtcTimestamp(updatedAt)) return null;
  if (!isOptionalTimestamp(submittedAt) || !isOptionalTimestamp(decidedAt)) return null;

  const input = parseInput(value.input);
  if (input === null || !Array.isArray(value.history) || value.history.length === 0) return null;
  const history = value.history.map(parseEntry);
  if (history.some((e) => e === null) || history[0]?.action !== 'created') return null;

  // The fields must agree with each other, so later screens can rely on them.
  const last = history.at(-1)?.action;
  if (!LAST_ACTIONS[status].includes(last ?? 'created')) return null;
  if ((submittedAt === null) !== (status === 'draft')) return null;
  if ((decidedAt !== null) !== (status === 'approved' || status === 'returned')) return null;

  return {
    id,
    ownerId,
    ownerName,
    status,
    input,
    history: history as HistoryEntry[],
    version,
    createdAt,
    updatedAt,
    submittedAt,
    decidedAt,
  };
}

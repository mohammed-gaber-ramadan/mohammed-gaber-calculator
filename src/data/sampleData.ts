// The sample plans of DR-1. Every timestamp is relative to the moment they are loaded (DR-1 #5)
// and stored as a UTC ISO string (A.6 #6).
import type { CourseInput, Currency, HistoryEntry, Person, PlanRecord, PlanStatus } from '../domain';
import { DEMO_APPROVER, DEMO_MANAGER, SECOND_MANAGER } from './demoPeople';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

interface Step {
  action: HistoryEntry['action'];
  /** Days before the load time. */
  daysAgo: number;
  reason?: string;
}

interface Sample {
  id: string;
  owner: Person;
  status: PlanStatus;
  name: string;
  /** Start and end dates, ISO 8601 (A.3). */
  period: [start: string, end: string];
  currency: Currency;
  teamSize: string;
  budget: string;
  courses: [name: string, costPerLearner: string, learners: string][];
  steps: Step[];
}

const SAMPLES: Sample[] = [
  {
    id: 'sample-layla-draft',
    owner: DEMO_MANAGER,
    status: 'draft',
    name: 'Customer service refresh',
    period: ['2027-04-01', '2027-06-30'],
    currency: 'SAR',
    teamSize: '40',
    budget: '50,000',
    // The second course is unfinished, as a draft may be (S-6 #4).
    courses: [
      ['Customer Service Excellence', '450.00', '40'],
      ['Handling Difficult Conversations', '600.00', ''],
    ],
    steps: [{ action: 'created', daysAgo: 2 }],
  },
  {
    // Plan E (A.2) with a budget of 30,000: over budget by SAR 8,000.00 (26.7%), as in S-16 #2.
    id: 'sample-layla-submitted',
    owner: DEMO_MANAGER,
    status: 'submitted',
    name: 'Sales onboarding',
    period: ['2027-01-01', '2027-03-31'],
    currency: 'SAR',
    teamSize: '25',
    budget: '30,000',
    courses: [
      ['Leadership Essentials', '1,200.00', '25'],
      ['Excel for Analysts', '800.00', '10'],
    ],
    steps: [
      { action: 'created', daysAgo: 6 },
      { action: 'submitted', daysAgo: 3 },
    ],
  },
  {
    id: 'sample-layla-approved',
    owner: DEMO_MANAGER,
    status: 'approved',
    name: 'Finance team upskilling',
    period: ['2027-01-01', '2027-12-31'],
    currency: 'AED',
    teamSize: '12',
    budget: '20,000.00',
    courses: [
      ['Financial Modelling', '1,250.00', '8'],
      ['Advanced Excel', '650.00', '12'],
    ],
    steps: [
      { action: 'created', daysAgo: 21 },
      { action: 'submitted', daysAgo: 19 },
      { action: 'approved', daysAgo: 17 },
    ],
  },
  {
    id: 'sample-layla-returned',
    owner: DEMO_MANAGER,
    status: 'returned',
    name: 'Leadership programme',
    period: ['2027-01-01', '2027-06-30'],
    currency: 'KWD',
    teamSize: '15',
    budget: '2,500.000',
    courses: [
      ['Leadership Essentials', '180.500', '15'],
      ['Coaching Skills', '95.250', '6'],
    ],
    steps: [
      { action: 'created', daysAgo: 9 },
      { action: 'submitted', daysAgo: 7 },
      {
        action: 'returned',
        daysAgo: 1,
        reason: 'Please bring the total within the KWD 2,500.000 budget, for example by reducing Coaching Skills learners, and resubmit.',
      },
    ],
  },
  {
    // Returned, then resubmitted: a history with more than one round (DR-1 #3).
    id: 'sample-layla-resubmitted',
    owner: DEMO_MANAGER,
    status: 'submitted',
    name: 'Digital skills for HR',
    period: ['2027-01-01', '2027-03-31'],
    currency: 'SAR',
    teamSize: '30',
    budget: '40,000',
    courses: [
      ['HR Analytics', '900.00', '20'],
      ['Digital Recruitment', '700.00', '25'],
    ],
    steps: [
      { action: 'created', daysAgo: 15 },
      { action: 'submitted', daysAgo: 13 },
      { action: 'returned', daysAgo: 11, reason: 'Reduce Digital Recruitment to 25 learners and resubmit.' },
      { action: 'resubmitted', daysAgo: 5 },
    ],
  },
  {
    // Arabic text, shown in its own reading direction (DR-1 #6, A.6 #5).
    id: 'sample-karim-submitted',
    owner: SECOND_MANAGER,
    status: 'submitted',
    name: 'برنامج تطوير المشرفين',
    period: ['2027-01-01', '2027-03-31'],
    currency: 'EGP',
    teamSize: '20',
    budget: '150,000',
    courses: [
      ['مهارات الإشراف الفعّال', '4,500.00', '20'],
      ['إدارة الوقت', '2,000.00', '20'],
    ],
    steps: [
      { action: 'created', daysAgo: 8 },
      { action: 'submitted', daysAgo: 4 },
    ],
  },
  {
    id: 'sample-karim-draft',
    owner: SECOND_MANAGER,
    status: 'draft',
    name: 'Warehouse safety refresher',
    period: ['2027-04-01', '2027-06-30'],
    currency: 'SAR',
    teamSize: '60',
    budget: '',
    courses: [['Workplace Safety Basics', '150.00', '60']],
    steps: [{ action: 'created', daysAgo: 1 }],
  },
];

function toRecord(sample: Sample, now: Date): PlanRecord {
  // Each step is its number of days before the load, plus its position in hours, so no two are equal.
  const at = (step: Step, index: number) => new Date(now.getTime() - step.daysAgo * DAY + index * HOUR).toISOString();
  const history: HistoryEntry[] = sample.steps.map((step, index) => {
    const actor = step.action === 'approved' || step.action === 'returned' ? DEMO_APPROVER : sample.owner;
    const base = { action: step.action, actorId: actor.id, actorName: actor.name, at: at(step, index) };
    return step.reason === undefined ? base : { ...base, reason: step.reason };
  });
  const lastAt = (actions: HistoryEntry['action'][]) =>
    history.filter((e) => actions.includes(e.action)).at(-1)?.at ?? null;
  const courses: CourseInput[] = sample.courses.map(([name, costPerLearner, learners]) => ({ name, costPerLearner, learners }));
  const decided = sample.status === 'approved' || sample.status === 'returned';

  return {
    id: sample.id,
    ownerId: sample.owner.id,
    ownerName: sample.owner.name,
    status: sample.status,
    input: {
      name: sample.name,
      periodStart: sample.period[0],
      periodEnd: sample.period[1],
      currency: sample.currency,
      teamSize: sample.teamSize,
      budget: sample.budget,
      courses,
    },
    history,
    version: 1,
    createdAt: history[0]?.at ?? now.toISOString(),
    updatedAt: history.at(-1)?.at ?? now.toISOString(),
    submittedAt: lastAt(['submitted', 'resubmitted']),
    decidedAt: decided ? lastAt(['approved', 'returned']) : null,
  };
}

/** DR-1: the sample plans, with timestamps relative to `now`. */
export function samplePlans(now: Date): PlanRecord[] {
  return SAMPLES.map((sample) => toRecord(sample, now));
}

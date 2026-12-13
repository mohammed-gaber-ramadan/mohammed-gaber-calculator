// Upgrades plans stored by an earlier version of the app (tbc.schemaVersion).
// Version 1 held the period as free text (`period`); version 2 holds a start and an end date (A.3).

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A version 1 plan as version 2: the `period` text is dropped and both period dates start empty, as a
 * draft's may. Everything else is kept exactly. Anything that is not a version 1 plan is returned unchanged,
 * so a malformed plan stays as it was and is still reported as unreadable (GR-6 #5).
 */
export function migratePlanV1ToV2(value: unknown): unknown {
  if (!isObject(value) || !isObject(value.input)) return value;
  const { period, ...input } = value.input;
  if (period === undefined && 'periodStart' in input) return value;
  return { ...value, input: { ...input, periodStart: '', periodEnd: '' } };
}

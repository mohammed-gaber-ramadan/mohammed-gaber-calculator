import { describe, expect, it } from 'vitest';
import { hrefOf, parseRoute } from './routing';

describe('parseRoute', () => {
  it('reads each screen address', () => {
    expect(parseRoute('#/sign-in')).toEqual({ kind: 'sign-in' });
    expect(parseRoute('#/plans')).toEqual({ kind: 'screen', screen: 'my-plans' });
    expect(parseRoute('#/plans/new')).toEqual({ kind: 'screen', screen: 'new-plan' });
    expect(parseRoute('#/approvals')).toEqual({ kind: 'screen', screen: 'awaiting-decision' });
    expect(parseRoute('#/approvals/decided')).toEqual({ kind: 'screen', screen: 'decided' });
  });

  it('reads a plan address and decodes its id', () => {
    expect(parseRoute('#/plans/sample-layla-draft')).toEqual({ kind: 'plan', id: 'sample-layla-draft' });
    expect(parseRoute('#/plans/a%20b')).toEqual({ kind: 'plan', id: 'a b' });
  });

  it('treats an empty, unknown or malformed address as the start screen', () => {
    for (const hash of ['', '#', '#/', '/plans', '#/nothing', '#/plans/a/b', '#/plans/%E0%A4%A']) {
      expect(parseRoute(hash)).toEqual({ kind: 'start' });
    }
  });

  it('builds addresses that parse back to the same route', () => {
    const routes = [
      { kind: 'sign-in' },
      { kind: 'screen', screen: 'my-plans' },
      { kind: 'screen', screen: 'new-plan' },
      { kind: 'screen', screen: 'awaiting-decision' },
      { kind: 'screen', screen: 'decided' },
      { kind: 'plan', id: 'id with/slash' },
    ] as const;
    for (const route of routes) {
      expect(parseRoute(hrefOf(route))).toEqual(route);
    }
  });
});

// Hash routes (#/plans, #/plans/<id>, #/approvals, #/approvals/decided), so the app works on any static host.
import { useEffect, useState } from 'react';
import type { Screen } from '../workflow';
import { confirmLeave, hasUnsavedChanges } from './unsaved/leaveGuard';

export type Route =
  | { kind: 'sign-in' }
  | { kind: 'start' }
  | { kind: 'screen'; screen: Screen }
  | { kind: 'plan'; id: string };

const SCREEN_PATHS: Record<Screen, string> = {
  'my-plans': '/plans',
  'new-plan': '/plans/new',
  'awaiting-decision': '/approvals',
  decided: '/approvals/decided',
};

/** Reads a location hash. Anything empty, unknown or malformed means the start screen. */
export function parseRoute(hash: string): Route {
  if (!hash.startsWith('#/')) return { kind: 'start' };
  const path = hash.slice(1);
  if (path === '/sign-in') return { kind: 'sign-in' };
  const screen = (Object.keys(SCREEN_PATHS) as Screen[]).find((candidate) => SCREEN_PATHS[candidate] === path);
  if (screen) return { kind: 'screen', screen };
  const plan = /^\/plans\/([^/]+)$/.exec(path);
  if (plan?.[1]) {
    try {
      return { kind: 'plan', id: decodeURIComponent(plan[1]) };
    } catch {
      return { kind: 'start' };
    }
  }
  return { kind: 'start' };
}

export function hrefOf(route: Route): string {
  switch (route.kind) {
    case 'sign-in':
      return '#/sign-in';
    case 'start':
      return '#/';
    case 'screen':
      return `#${SCREEN_PATHS[route.screen]}`;
    case 'plan':
      return `#/plans/${encodeURIComponent(route.id)}`;
  }
}

/** Goes to a route. `replace` swaps the current history entry, so Back cannot return to it. */
export function navigate(route: Route, { replace = false }: { replace?: boolean } = {}): void {
  const href = hrefOf(route);
  if (replace) window.location.replace(href);
  else window.location.hash = href;
}

/** The current route; updates on every hash change, including Back and Forward. */
export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    let shown = window.location.hash;
    const show = (target: string) => {
      shown = target;
      setRoute(parseRoute(target));
    };
    const update = () => {
      const target = window.location.hash;
      if (target === shown) return;
      // S-6 #7: leaving a plan with unsaved changes asks first. The current history entry (the one a link
      // added, or the one Back or Forward moved to) shows the plan's address while the question is open;
      // replaceState fires no hashchange. Leave puts the target back in that same entry, so the history
      // ends up exactly as the link or the Back button left it, with no extra entry.
      if (hasUnsavedChanges()) {
        window.history.replaceState(window.history.state, '', shown);
        void confirmLeave().then((leave) => {
          if (!leave) return;
          window.history.replaceState(window.history.state, '', target);
          show(target);
        });
        return;
      }
      show(target);
    };
    window.addEventListener('hashchange', update);
    return () => {
      window.removeEventListener('hashchange', update);
    };
  }, []);
  return route;
}

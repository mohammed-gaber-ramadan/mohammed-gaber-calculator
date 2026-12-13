// Hash routes (#/plans, #/plans/<id>, #/approvals), so the app works on any static host.
import { useEffect, useState } from 'react';
import type { Screen } from '../workflow';

export type Route =
  | { kind: 'sign-in' }
  | { kind: 'start' }
  | { kind: 'screen'; screen: Screen }
  | { kind: 'plan'; id: string };

const SCREEN_PATHS: Record<Screen, string> = {
  'my-plans': '/plans',
  'new-plan': '/plans/new',
  'awaiting-decision': '/approvals',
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
    const update = () => {
      setRoute(parseRoute(window.location.hash));
    };
    window.addEventListener('hashchange', update);
    return () => {
      window.removeEventListener('hashchange', update);
    };
  }, []);
  return route;
}

import { createElement, Fragment, type ReactNode } from 'react';

const PLACEHOLDER = /\{(\w+)\}/g;

/** Fills {name} placeholders with plain text, e.g. for an accessible name or a live announcement. */
export function fillText(template: string, values: Record<string, string>): string {
  return template.replace(PLACEHOLDER, (match, key: string) => values[key] ?? match);
}

/**
 * Fills {name} placeholders with React nodes, so a value can be isolated in its own direction
 * (A.6 #5). User text stays text: nothing here builds HTML.
 */
export function fillNodes(template: string, values: Record<string, ReactNode>): ReactNode {
  const parts = template.split(PLACEHOLDER);
  // split() with a capture group alternates text and placeholder names: text, key, text, key, text.
  return parts.map((part, index) =>
    index % 2 === 0 ? part : createElement(Fragment, { key: index }, part in values ? values[part] : `{${part}}`),
  );
}

// A message to show on the next screen, e.g. "Draft saved" after a new plan moves to its own address.
import type { MessageKey } from './i18n/en';

export interface Flash {
  key: MessageKey;
  /** status: a confirmation; error: something did not happen. */
  kind: 'status' | 'error';
}

let pending: Flash | null = null;

export function setFlash(key: MessageKey, kind: Flash['kind'] = 'status'): void {
  pending = { key, kind };
}

/** Returns the pending message once, then forgets it. */
export function takeFlash(): Flash | null {
  const message = pending;
  pending = null;
  return message;
}

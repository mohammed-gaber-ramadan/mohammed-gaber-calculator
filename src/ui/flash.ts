// A message to show on the next screen, e.g. "Draft saved" after a new plan moves to its own address.
import type { MessageKey } from './i18n/en';

let pending: MessageKey | null = null;

export function setFlash(message: MessageKey): void {
  pending = message;
}

/** Returns the pending message once, then forgets it. */
export function takeFlash(): MessageKey | null {
  const message = pending;
  pending = null;
  return message;
}

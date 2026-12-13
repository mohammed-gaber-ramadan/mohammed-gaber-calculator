// S-6 #7: one place that knows whether the open plan has unsaved changes, and asks before leaving.
// The plan editor registers a check while it is on screen; routing and sign-out ask through here.

type Check = () => boolean;
type Ask = () => Promise<boolean>;

let check: Check | null = null;
let ask: Ask | null = null;

/** The editor registers its "has unsaved changes" check; the returned function removes it. */
export function registerUnsavedCheck(next: Check): () => void {
  check = next;
  return () => {
    if (check === next) check = null;
  };
}

export function hasUnsavedChanges(): boolean {
  return check?.() ?? false;
}

/** The provider that shows the dialog sets this. */
export function setLeavePrompt(next: Ask | null): void {
  ask = next;
}

/**
 * Resolves true when it is fine to leave: nothing unsaved, or the user chose to leave. Leaving drops
 * the check, so the next screen is not blocked by the editor that is going away.
 */
export async function confirmLeave(): Promise<boolean> {
  if (!hasUnsavedChanges()) return true;
  const leave = ask ? await ask() : true;
  if (leave) check = null;
  return leave;
}

/** Drops the check without asking, e.g. before the user reloads on purpose (S-6 #9). */
export function clearUnsavedCheck(): void {
  check = null;
}

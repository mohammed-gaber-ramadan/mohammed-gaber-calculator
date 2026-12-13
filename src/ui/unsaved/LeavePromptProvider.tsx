import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useLanguage } from '../i18n/LanguageContext';
import { hasUnsavedChanges, setLeavePrompt } from './leaveGuard';

/**
 * S-6 #7: shows "Leave without saving? Your changes will be lost." when the user leaves a plan with
 * unsaved changes inside the app. A reload or closing the tab gets the browser's own warning.
 */
export function LeavePromptProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const resolver = useRef<((leave: boolean) => void) | null>(null);

  useEffect(() => {
    setLeavePrompt(
      () =>
        new Promise<boolean>((resolve) => {
          resolver.current?.(false);
          resolver.current = resolve;
          setOpen(true);
        }),
    );
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges()) return;
      event.preventDefault();
      // Older Safari shows its warning only when returnValue is set.
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      setLeavePrompt(null);
      window.removeEventListener('beforeunload', beforeUnload);
    };
  }, []);

  const answer = (leave: boolean) => {
    setOpen(false);
    resolver.current?.(leave);
    resolver.current = null;
  };

  return (
    <>
      {children}
      <ConfirmDialog
        open={open}
        message={t('leaveConfirm')}
        confirmLabel={t('leave')}
        cancelLabel={t('stay')}
        onConfirm={() => {
          answer(true);
        }}
        onCancel={() => {
          answer(false);
        }}
      />
    </>
  );
}

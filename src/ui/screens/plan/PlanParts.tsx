// Parts shared by the plan editor and the read-only plan view: status, return reason and history.
import { useId } from 'react';
import type { HistoryEntry, PlanStatus } from '../../../domain';
import { formatDateTime } from '../../format';
import { fillNodes } from '../../i18n/fill';
import { useLanguage } from '../../i18n/LanguageContext';
import { HISTORY_LABEL, STATUS_LABEL } from '../../statusLabels';

/** A status as text, never by colour alone (GR-4 #5). */
export function StatusBadge({ status }: { status: PlanStatus }) {
  const { t } = useLanguage();
  return (
    <span className={`status-badge status-badge--${status}`} data-testid="plan-status">
      {t(STATUS_LABEL[status])}
    </span>
  );
}

export function StatusLine({ status }: { status: PlanStatus }) {
  const { t } = useLanguage();
  return (
    <p className="plan-status-line">
      {t('statusLabel')}: <StatusBadge status={status} />
    </p>
  );
}

/** S-10 #1, #3: the reason, who returned the plan and when, at the top of the plan. */
export function ReturnedBanner({ entry }: { entry: HistoryEntry }) {
  const { t, language } = useLanguage();
  const headingId = useId();
  return (
    <section className="returned-banner" aria-labelledby={headingId} data-testid="returned-banner">
      <h2 id={headingId}>{t('returnedHeading')}</h2>
      <p className="returned-banner__by">
        {fillNodes(t('returnedBy'), {
          name: <bdi>{entry.actorName}</bdi>,
          time: <bdi>{formatDateTime(entry.at, language)}</bdi>,
        })}
      </p>
      {/* User-entered text: rendered as text, line breaks kept, in its own direction (A.3 #6, A.6 #5). */}
      <p className="reason-text" dir="auto" data-testid="return-reason">
        {entry.reason}
      </p>
    </section>
  );
}

/** A.4 #3, S-10 #2, S-19: every history entry, oldest first, with its actor, time and any reason. */
export function HistoryList({ history }: { history: readonly HistoryEntry[] }) {
  const { t, language } = useLanguage();
  const headingId = useId();
  return (
    <section className="card history" aria-labelledby={headingId}>
      <h2 id={headingId}>{t('historyHeading')}</h2>
      <ol className="history__list" data-testid="history">
        {history.map((entry, index) => (
          <li key={`${entry.at}-${String(index)}`} className="history__entry" data-testid="history-entry">
            <p className="history__what">
              {fillNodes(t('historyBy'), {
                action: <strong>{t(HISTORY_LABEL[entry.action])}</strong>,
                name: <bdi>{entry.actorName}</bdi>,
              })}
            </p>
            <p className="history__when">
              <bdi>{formatDateTime(entry.at, language)}</bdi>
            </p>
            {entry.reason !== undefined && (
              <p className="reason-text" dir="auto">
                <span className="visually-hidden">{t('reasonLabel')}: </span>
                {entry.reason}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

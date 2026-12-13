// The interface text for each plan status and history action (A.4).
import type { HistoryAction, PlanStatus } from '../domain';
import type { MessageKey } from './i18n/en';

export const STATUS_LABEL: Record<PlanStatus, MessageKey> = {
  draft: 'statusDraft',
  submitted: 'statusSubmitted',
  approved: 'statusApproved',
  returned: 'statusReturned',
};

export const HISTORY_LABEL: Record<HistoryAction, MessageKey> = {
  created: 'historyCreated',
  submitted: 'historySubmitted',
  returned: 'historyReturned',
  resubmitted: 'historyResubmitted',
  approved: 'historyApproved',
};

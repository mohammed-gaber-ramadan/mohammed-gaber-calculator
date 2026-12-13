import type { Currency } from '../../../domain';
import { formatAmount } from '../../format';
import { useLanguage } from '../../i18n/LanguageContext';
import { WarningIcon } from './WarningIcon';

interface SummaryBarProps {
  totalCost: bigint | null;
  overBudget: boolean;
  currency: Currency;
  onSeeResults: () => void;
}

/**
 * Below 768 px only (CSS): the total and an over-budget marker stay on screen, and the full results
 * are one tap away (GR-2 #2). The page keeps room below its content for this bar, so a focused field
 * is never hidden behind it.
 */
export function SummaryBar({ totalCost, overBudget, currency, onSeeResults }: SummaryBarProps) {
  const { t, language } = useLanguage();
  return (
    <div className="summary-bar" data-testid="summary-bar">
      <div className="summary-bar__figures">
        <span className="summary-bar__label">
          {t('totalCostLabel')}
          {overBudget && (
            <span className="summary-bar__marker">
              <WarningIcon />
              {t('overBudgetMarker')}
            </span>
          )}
        </span>
        <bdi className="summary-bar__total figure">
          {totalCost === null ? t('noValue') : formatAmount(totalCost, currency, language)}
        </bdi>
      </div>
      <button type="button" className="button button--primary" onClick={onSeeResults}>
        {t('seeResults')}
      </button>
    </div>
  );
}

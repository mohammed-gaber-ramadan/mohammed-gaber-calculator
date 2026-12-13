import { useEffect, useRef } from 'react';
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
  const bar = useRef<HTMLDivElement>(null);

  // The bar grows when its text wraps (Arabic, large text, long amounts). Its measured height sets the
  // room kept below the page and the scroll padding, so a focused field is never hidden behind it.
  useEffect(() => {
    const element = bar.current;
    const root = document.documentElement;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      const height = element.getBoundingClientRect().height;
      if (height > 0) root.style.setProperty('--summary-bar-height', `${String(Math.ceil(height))}px`);
      else root.style.removeProperty('--summary-bar-height');
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--summary-bar-height');
    };
  }, []);

  return (
    <div ref={bar} className="summary-bar" data-testid="summary-bar">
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

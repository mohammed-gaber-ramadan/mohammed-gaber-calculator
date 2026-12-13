import type { Screen } from '../../../workflow';
import { useLanguage } from '../../i18n/LanguageContext';
import type { MessageKey } from '../../i18n/en';
import { hrefOf } from '../../routing';
import { BackArrowIcon } from './BackArrowIcon';

/**
 * A link back to a list, above a plan's heading. It is an ordinary address change, so routing's
 * unsaved-changes guard asks "Leave without saving?" first when there is anything unsaved (S-6 #7, S-18 #7).
 */
export function BackLink({ screen, label }: { screen: Screen; label: MessageKey }) {
  const { t } = useLanguage();
  return (
    <p className="back-link">
      <a href={hrefOf({ kind: 'screen', screen })}>
        <BackArrowIcon />
        {t(label)}
      </a>
    </p>
  );
}

/** The manager's way back from any plan page to My plans. */
export function BackToMyPlans() {
  return <BackLink screen="my-plans" label="backToMyPlans" />;
}

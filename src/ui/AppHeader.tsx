import { useLanguage } from './i18n/LanguageContext';
import { otherLanguage } from './i18n/language';

export function AppHeader() {
  const { language, setLanguage, t } = useLanguage();
  const target = otherLanguage(language);

  return (
    <header className="app-header">
      <span className="app-header__name">{t('appName')}</span>
      <button
        type="button"
        className="button button--secondary"
        lang={target}
        onClick={() => {
          setLanguage(target);
        }}
      >
        {t('languageSwitch')}
      </button>
    </header>
  );
}

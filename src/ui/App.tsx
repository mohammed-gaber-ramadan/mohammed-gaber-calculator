import { AppHeader } from './AppHeader';
import { useLanguage } from './i18n/LanguageContext';

export function App() {
  const { t } = useLanguage();

  return (
    <>
      <AppHeader />
      <main className="app-main">
        <h1>{t('shellHeading')}</h1>
        <p>{t('shellIntro')}</p>
      </main>
    </>
  );
}

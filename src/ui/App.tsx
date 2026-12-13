import { AppHeader } from './AppHeader';
import { useLanguage } from './i18n/LanguageContext';

export function App() {
  const { t } = useLanguage();

  return (
    <>
      <AppHeader />
      <main className="app-main">
        <section className="card" aria-labelledby="shell-heading">
          <h1 id="shell-heading">{t('shellHeading')}</h1>
          <p>{t('shellIntro')}</p>
        </section>
      </main>
    </>
  );
}

import { useLanguage } from './i18n/LanguageContext';
import { otherLanguage } from './i18n/language';
import { roleLabelKey } from './roleLabel';
import { useSession } from './session/SessionContext';
import { confirmLeave } from './unsaved/leaveGuard';

export function AppHeader() {
  const { language, setLanguage, t } = useLanguage();
  const { person, signOut } = useSession();
  const target = otherLanguage(language);

  return (
    <header className="app-header">
      <span className="app-header__name">{t('appName')}</span>
      <div className="app-header__actions">
        {/* S-12 #1, S-20 #1: the signed-in person's name and role. */}
        {person && (
          <span className="app-header__person">
            <bdi className="app-header__person-name">{person.name}</bdi>
            <span>{t(roleLabelKey(person.role))}</span>
          </span>
        )}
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
        {person && (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              // S-6 #7: signing out with unsaved changes asks first.
              void confirmLeave().then((leave) => {
                if (leave) signOut();
              });
            }}
          >
            {t('signOut')}
          </button>
        )}
      </div>
    </header>
  );
}

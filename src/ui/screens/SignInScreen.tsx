import { useId, useRef, useState, type SyntheticEvent } from 'react';
import { DEMO_ACCOUNTS } from '../../data';
import { useLanguage } from '../i18n/LanguageContext';
import { roleLabelKey } from '../roleLabel';
import { useSession } from '../session/SessionContext';

type Problem = 'empty' | 'incorrect' | null;

/** S-12 #1–#3, S-20 #1–#2, DR-3 #1 and #3. */
export function SignInScreen() {
  const { t } = useLanguage();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // The problem is kept as a code, so its message follows a language switch (A.6 #7).
  const [problem, setProblem] = useState<Problem>(null);
  // Counts failed attempts: the alert is remounted each time, so a repeated message is announced again.
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const ids = { heading: useId(), error: useId(), email: useId(), password: useId(), demo: useId() };

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await signIn(email, password);
    setBusy(false);
    if (result.ok) return;
    setProblem(result.reason);
    setAttempt((count) => count + 1);
    if (result.reason === 'incorrect') {
      // S-12 #2: the email stays, the password is cleared.
      setPassword('');
      passwordRef.current?.focus();
    } else {
      (email.trim() === '' ? emailRef : passwordRef).current?.focus();
    }
  }

  // Mark only the fields with a problem: both when the pair is wrong, only the empty ones when empty.
  const emailInvalid = problem === 'incorrect' || (problem === 'empty' && email.trim() === '');
  const passwordInvalid = problem === 'incorrect' || (problem === 'empty' && password === '');

  return (
    <main className="app-main app-main--narrow">
      <section className="card" aria-labelledby={ids.heading}>
        <h1 id={ids.heading} tabIndex={-1}>
          {t('signInHeading')}
        </h1>
        <p>{t('signInIntro')}</p>

        <form className="form" noValidate onSubmit={(event) => void submit(event)}>
          {problem && (
            <p key={attempt} id={ids.error} className="form__error" role="alert">
              {t(problem === 'empty' ? 'signInEmpty' : 'signInIncorrect')}
            </p>
          )}
          <div className="field">
            <label htmlFor={ids.email}>{t('emailLabel')}</label>
            <input
              ref={emailRef}
              id={ids.email}
              type="email"
              dir="ltr"
              autoComplete="username"
              value={email}
              aria-invalid={emailInvalid || undefined}
              aria-describedby={emailInvalid ? ids.error : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor={ids.password}>{t('passwordLabel')}</label>
            <input
              ref={passwordRef}
              id={ids.password}
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={password}
              aria-invalid={passwordInvalid || undefined}
              aria-describedby={passwordInvalid ? ids.error : undefined}
              onChange={(event) => {
                setPassword(event.target.value);
              }}
            />
          </div>
          <button type="submit" className="button button--primary" disabled={busy}>
            {t('signInButton')}
          </button>
        </form>
      </section>

      <section className="card demo-accounts" aria-labelledby={ids.demo}>
        <h2 id={ids.demo}>{t('demoCredentialsHeading')}</h2>
        <p>{t('demoCredentialsIntro')}</p>
        <ul className="demo-accounts__list">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email} className="demo-accounts__item">
              <div>
                <p className="demo-accounts__name">
                  <bdi>{account.person.name}</bdi> · {t(roleLabelKey(account.person.role))}
                </p>
                <dl className="demo-accounts__values">
                  <dt>{t('emailLabel')}</dt>
                  <dd dir="ltr">{account.email}</dd>
                  <dt>{t('passwordLabel')}</dt>
                  <dd dir="ltr">{account.password}</dd>
                </dl>
              </div>
              <button
                type="button"
                className="button button--secondary"
                // The spoken name is the plain sentence; the visible one isolates the name (below).
                aria-label={t('useAccount').replace('{name}', () => account.person.name)}
                onClick={() => {
                  // DR-3 #3: fills both fields; the user then signs in.
                  setEmail(account.email);
                  setPassword(account.password);
                  setProblem(null);
                  emailRef.current?.focus();
                }}
              >
                {/* The name is isolated so it keeps its own direction in Arabic (A.6 #5). */}
                {t('useAccount')
                  .split('{name}')
                  .flatMap((part, index) => (index === 0 ? [part] : [<bdi key={index}>{account.person.name}</bdi>, part]))}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LoadingState, Screen, Stack, Icon } from '@/shared/ui';
import { routes } from '@/shared/config';
import { usePageTitle } from '@/shared/lib';
import styles from './loading.module.scss';
import { texts } from '../texts';

const loadingSteps = [texts.proveryaemSoedinenie, texts.zagruzhaemSpravochnikUprazhneniy, texts.gotovimRabotuBezSeti];

/** Экран загрузки. Через ~3,5 с сам переходит на приветствие; добавьте ?hold к адресу, чтобы остаться. */
export function LoadingPage({ onFirstVisitComplete }: { onFirstVisitComplete?: () => void }) {
  usePageTitle(texts.zagruzka);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const hold = params.has('hold');
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (onFirstVisitComplete) {
      const timer = window.setTimeout(onFirstVisitComplete, 4000);
      return () => window.clearTimeout(timer);
    }

    const timers = [window.setTimeout(() => setStep(1), 1000), window.setTimeout(() => setStep(2), 2000), window.setTimeout(() => setStep(3), 3000)];
    if (!hold) timers.push(window.setTimeout(() => navigate(routes.welcome, { replace: true }), 3700));
    return () => timers.forEach(window.clearTimeout);
  }, [hold, navigate, onFirstVisitComplete]);

  return (
    <Screen>
      <Stack className="rise" style={{ alignItems: 'center', maxWidth: 400, width: '100%', textAlign: 'center', gap: 22 }}>
        <h1 className="h1" style={{ fontSize: 34 }}>{texts.ploschadka}</h1>
        <LoadingState message={onFirstVisitComplete ? texts.firstVisitWelcome : texts.zagruzhaemKartuIVashiProgrammy} />
        {!onFirstVisitComplete && <>
          <ul className={`col g8 small ${styles.checklist}`} style={{ alignItems: 'flex-start', width: '100%', margin: 0, padding: 0, listStyle: 'none' }}>
            {loadingSteps.map((text, i) => {
              const state = i < step ? 'done' : i === step ? 'active' : 'pending';
              return (
                <li key={text} className={`row g8${state === 'pending' ? ` ${styles.pending}` : ''}${state === 'active' ? ' muted' : ''}`}>
                  <span
                    key={state}
                    className={`ico ${state === 'done' ? styles.pop : state === 'active' ? 'info' : 'idle'}`}
                    style={{ width: 28, height: 28, borderRadius: 9 }}
                  >
                    {state === 'done' ? (
                      <Icon name="check" size="s" />
                    ) : state === 'active' ? (
                      <span className={styles.spin}>
                        <Icon name="refresh" size="s" />
                      </span>
                    ) : (
                      <Icon name="clock" size="s" />
                    )}
                  </span>
                  {text}
                </li>
              );
            })}
          </ul>
          <Stack style={{ width: '100%', gap: 10, marginTop: 8 }}>
            <Link className="btn primary block" to={routes.welcome}>{texts.prodolzhit}<Icon name="chev" size="s" />
            </Link>
            <Link className="btn ghost block" to={routes.error('500')}>{texts.netSvyaziPokazatOshibku}</Link>
          </Stack>
        </>}
      </Stack>
    </Screen>
  );
}

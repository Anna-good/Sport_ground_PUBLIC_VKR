import { useMinimumLoading } from '@/shared/lib';
import styles from './onboardingWizard.module.scss';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  goals,
  restrictions,
  loadQuestionnaire,
  saveQuestionnaire,
  profileGoals,
  profileRestrictions,
  ProfileSessionExpired,
} from '@/entities/user';
import { routes } from '@/shared/config';
import { ProgressTrack, Card, Fill, Grid, Inline, Stack, Banner, Icon, Logo, type IconName, LoadingState } from '@/shared/ui';
import { texts } from '../texts';

const maxDisplayNameLength = 30;
const freqs = [1, 2, 3, 4, 5];
const durs = [20, 30, 45, 60];
const selfTestFields = [
  { key: 'push', label: texts.otzhimaniyaRaz },
  { key: 'squat', label: texts.prisedaniyaRaz },
  { key: 'pull', label: texts.podtyagivaniyaRaz },
  { key: 'plank', label: texts.plankaSekund },
] as const;

function weekTotal(freq: number, dur: number) {
  const total = freq * dur;
  const text = total >= 60 ? texts.ch(Math.floor(total / 60), total % 60 ? texts.min(total % 60) : '') : texts.min2(total);
  return texts.min3(freq, dur, text);
}

/** Пятишаговая анкета: цель, расписание, исключения, год рождения, самотест. */
export function OnboardingWizard() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
    const initialStep = Math.min(5, Math.max(1, Number(params.get('step')) || 1));
  const isEditing = params.get('edit') === '1';

  const [step, setStep] = useState(initialStep);
  const [goal, setGoal] = useState(1);
  const [freq, setFreq] = useState(3);
  const [dur, setDur] = useState(30);
  const [restr, setRestr] = useState<number[]>([]);
  const [year, setYear] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [displayNameError, setDisplayNameError] = useState('');
  const [yearError, setYearError] = useState('');
  const [tests, setTests] = useState({ push: '', squat: '', pull: '', plank: '' });

  const [parQAcknowledged, setParQAcknowledged] = useState(false);
  const [savedLevel, setSavedLevel] = useState<number | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;

    loadQuestionnaire()
      .then((profile) => {
        if (!active || profile === null) return;

        setGoal(profileGoals.indexOf(profile.goal));
        setFreq(profile.sessions_per_week);
        setDur(profile.session_minutes);
        setYear(String(profile.birth_year));
        setDisplayName(profile.display_name ?? '');
        setRestr(profile.restriction_codes.map((code) => profileRestrictions.indexOf(code)));
        setParQAcknowledged(profile.par_q_acknowledged);
        setSavedLevel(profile.fitness_level);
      })
      .catch((err) => {
        if (!active) return;

        if (err instanceof ProfileSessionExpired) {
          setNeedsLogin(true);
          return;
        }

        setLoadError(texts.neUdalosZagruzitAnketuObnoviteStranitsu);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const validateYear = () => {
    const max = new Date().getFullYear();
    const value = Number(year);

    if (!/^\d{4}$/.test(year) || value < 1920 || value > max) {
      setYearError(texts.vvediteGodIzChetyryokhTsifrOt(max));
      return false;
    }

    setYearError('');
    return true;
  };

  function validatePersonalDetails() {
    const yearValid = validateYear();
    const length = Array.from(displayName.trim()).length;
    const nameError = length === 0 ? texts.displayNameRequired
      : length > maxDisplayNameLength ? texts.displayNameTooLong(maxDisplayNameLength) : '';
    setDisplayNameError(nameError);
    return yearValid && !nameError;
  }

  const next = () => {
    if (step === 4 && !validatePersonalDetails()) return;
    setSaveError('');
    setStep((s) => Math.min(5, s + 1));
  };

  const submit = async (skipTest: boolean) => {
    if (saving) return;
    setSaveError('');

    if (!validatePersonalDetails()) {
      setStep(4);
      return;
    }

    if (!skipTest && selfTestFields.some(({ key }) => !/^\d{1,3}$/.test(tests[key]))) {
      setSaveError(texts.zapolniteVseChetyrePolyaSamotestaIli);
      return;
    }

    setSaving(true);

    try {
      await saveQuestionnaire({
        goal: profileGoals[goal],
        sessions_per_week: freq,
        session_minutes: dur,
        birth_year: Number(year),
        display_name: displayName.trim(),
        restriction_codes: restr.map((index) => profileRestrictions[index]),
        par_q_acknowledged: parQAcknowledged,
        self_test: skipTest ? null : {
          push: Number(tests.push),
          squat: Number(tests.squat),
          pull: Number(tests.pull),
          plank: Number(tests.plank),
        },
      });

      navigate(isEditing ? routes.profile : routes.home, { replace: true });
    } catch (err) {
      if (err instanceof ProfileSessionExpired) {
        navigate(routes.login, { replace: true });
        return;
      }

      setSaveError(err instanceof Error ? err.message : texts.neUdalosSokhranitAnketu);
    } finally {
      setSaving(false);
    }
  };

  const showLoading = useMinimumLoading(loading);
  useEffect(() => {
    if (needsLogin && !showLoading) navigate(routes.login, { replace: true });
  }, [navigate, needsLogin, showLoading]);

  if (showLoading) {
    return <LoadingState message={texts.zagruzhaemAnketu} />;
  }

  if (needsLogin) return null;

  if (loadError) {
    return <Banner tone="err" icon="info" role="alert">{loadError}</Banner>;
  }

  const chip = (on: boolean) => `chip pri${on ? ' on' : ''}`;

  return (
    <Stack style={{ width: '100%', maxWidth: 640, gap: 16 }}>
        <Inline className="between">
          <Logo text={false} />
          <b className="small" aria-live="polite">{texts.shag}{step}{texts.iz5}</b>
        </Inline>
        <ProgressTrack role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step} aria-label={texts.progressAnkety}>
          <i style={{ width: `${step * 20}%` }} />
        </ProgressTrack>

        <Card className="col" style={{ gap: 18, minHeight: 380 }}>
          <Stack className="rise" style={{ gap: 18 }} key={step}>
            {step === 1 && (
              <>
                <div>
                  <h1 className="h2">{texts.kakayaUVasTsel}</h1>
                  <p className="muted small mt6">{texts.otTseliZavisyatChisloPodkhodovOtdykh}</p>
                </div>
                <Stack className="g8" role="group" aria-label={texts.tsel}>
                  {goals.map((g, i) => (
                    <button key={g.name} type="button" className={`${styles.goal}${goal === i ? ` ${styles.on}` : ''}`} aria-pressed={goal === i} onClick={() => setGoal(i)}>
                      <span className={`ico ${g.tone}`}>
                        <Icon name={g.icon as IconName} />
                      </span>
                      <span className="grow">
                        <b>{g.name}</b>
                        <br />
                        <span className="small muted">{g.text}</span>
                      </span>
                    </button>
                  ))}
                </Stack>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <h1 className="h2">{texts.raspisanie}</h1>
                  <p className="muted small mt6">{texts.skolkoRazVNedelyuIKak}</p>
                </div>
                <div>
                  <span className="label" id="freqL">{texts.zanyatiyVNedelyu}</span>
                  <Inline className="wrap g8" role="group" aria-labelledby="freqL">
                    {freqs.map((n) => (
                      <button key={n} type="button" className={chip(freq === n)} aria-pressed={freq === n} onClick={() => setFreq(n)}>
                        {n}{texts.vNed}</button>
                    ))}
                  </Inline>
                </div>
                <div>
                  <span className="label" id="durL">{texts.dlitelnostZanyatiya}</span>
                  <Inline className="wrap g8" role="group" aria-labelledby="durL">
                    {durs.map((n) => (
                      <button key={n} type="button" className={chip(dur === n)} aria-pressed={dur === n} onClick={() => setDur(n)}>
                        {n}{texts.min4}</button>
                    ))}
                  </Inline>
                </div>
                <Banner tone="ok" icon="clock">{texts.vNedelyu}{weekTotal(freq, dur)}
                </Banner>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <h1 className="h2">{texts.chtoIsklyuchitIzProgrammy}</h1>
                  <p className="muted small mt6">{texts.otmetteNagruzkiKotoryeVamNePodkhodyat}</p>
                </div>
                <Inline className="wrap g8" role="group" aria-label={texts.isklyucheniya}>
                  {restrictions.map((t, i) => {
                    const on = restr.includes(i);
                    return (
                      <button
                        key={t}
                        type="button"
                        className={chip(on)}
                        aria-pressed={on}
                        onClick={() => setRestr((r) => (on ? r.filter((x) => x !== i) : [...r, i]))}
                      >
                        {t}
                      </button>
                    );
                  })}
                </Inline>
                <Banner tone="info" icon="shield">{texts.peredZanyatiyamiRekomenduemProytiSamoproverkuPar}</Banner>
                                <label className="check">
                  <input
                    type="checkbox"
                    checked={parQAcknowledged}
                    onChange={(e) => setParQAcknowledged(e.target.checked)}
                  />
                  <span>{texts.yaOznakomilsyaSRekomendatsieyProytiSamoproverku}</span>
                </label>
              </>
            )}

            {step === 4 && (
              <>
                <div>
                  <h1 className="h2">{texts.personalDetails}</h1>
                  <p className="muted small mt6">{texts.nuzhenChtobyPodobratBoleeOstorozhnuyuNagruzku}</p>
                </div>
                <div>
                  <label className="label" htmlFor="displayName">{texts.displayNameLabel}</label>
                  <input id="displayName" className="input" autoComplete="nickname" required
                    maxLength={maxDisplayNameLength} value={displayName}
                    onChange={(event) => {
                      setDisplayName(event.target.value);
                      setDisplayNameError('');
                    }}
                    aria-invalid={Boolean(displayNameError) || undefined}
                    aria-describedby="displayNameHint" />
                  <p className={displayNameError ? 'err' : 'hint'} id="displayNameHint"
                    role={displayNameError ? 'alert' : undefined}>
                    {displayNameError || texts.displayNameHint(maxDisplayNameLength)}
                  </p>
                </div>
                <div>
                  <label className="label" htmlFor="yb">{texts.godRozhdeniya}</label>
                  <input
                    id="yb"
                    className="input"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder={texts.naprimer1990}
                    style={{ maxWidth: 240 }}
                    value={year}
                    onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))}
                    aria-invalid={!!yearError || undefined}
                    aria-describedby="ybHint"
                  />
                  <p className={yearError ? 'err' : 'hint'} id="ybHint" role={yearError ? 'alert' : undefined}>
                    {yearError || texts.myKhranimTolkoGodNePolnuyu}
                  </p>
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <div>
                  <h1 className="h2">{texts.samotest}</h1>
                  <p className="muted small mt6">{texts.vvediteMaksimumPovtoreniyVKazhdomUprazhnenii}</p>
                </div>
                <Grid className="g2 keep2" style={{ gap: 12 }}>
                  {selfTestFields.map((t) => (
                    <div key={t.key}>
                      <label className="label" htmlFor={`test${t.key[0].toUpperCase()}${t.key.slice(1)}`}>
                        {t.label}
                      </label>
                      <input
                        id={`test${t.key[0].toUpperCase()}${t.key.slice(1)}`}
                        className="input"
                        inputMode="numeric"
                        maxLength={3}
                        placeholder={texts.label0}
                        value={tests[t.key]}
                        onChange={(e) => setTests((s) => ({ ...s, [t.key]: e.target.value.replace(/\D/g, '') }))}
                      />
                    </div>
                  ))}
                </Grid>
                                <p className="hint">
                  {savedLevel === null
                    ? texts.priSokhraneniiBezSamotestaBudetUstanovlen
                    : texts.tekuschiyUrovenChtobySokhranitEgoProdolzhite(savedLevel)}
                </p>
              </>
            )}
          </Stack>

                    {saveError && (
            <Banner tone="err" icon="info" role="alert">{saveError}</Banner>
          )}

          <Inline className="wrap g8 mtAuto" style={{ paddingTop: 8 }}>
            {step === 1 ? (
              <Link className="btn ghost" to={isEditing ? routes.profile : routes.home}>
                <Icon name="back" size="s" />{texts.nazad}</Link>
            ) : (
              <button
                type="button"
                className="btn ghost"
                disabled={saving}
                onClick={() => {
                  setSaveError('');
                  setStep((s) => s - 1);
                }}
              >
                <Icon name="back" size="s" />{texts.nazad}</button>
            )}

            <Fill />

            {step === 5 && (
              <button
                type="button"
                className="btn ghost"
                disabled={saving}
                onClick={() => void submit(true)}
              >
                {savedLevel === null ? texts.propustitTest : texts.sokhranitPrezhniyUroven}
              </button>
            )}

            {step < 5 ? (
              <button type="button" className="btn primary" onClick={next}>{texts.dalee}<Icon name="chev" size="s" />
              </button>
            ) : (
              <button
                type="button"
                className="btn accent"
                disabled={saving}
                onClick={() => void submit(false)}
              >
                {saving ? texts.sokhranyaem : texts.sokhranitSRezultatamiTesta}
              </button>
            )}
          </Inline>
        </Card>
    </Stack>
  );
}

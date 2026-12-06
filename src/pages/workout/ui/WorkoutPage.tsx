import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExerciseIllustration, loadExercise, type Exercise } from '@/entities/exercise';
import {
  exerciseTarget, getCurrentProgramme, getWorkout, ProgrammeRequestError,
  saveWorkoutSet, skipWorkoutRest, startWorkout, swapWorkoutExercise, type WorkoutDetails,
} from '@/entities/workout';
import { routes } from '@/shared/config';
import { useNow, usePageTitle, minimumLoadingMs } from '@/shared/lib';
import { Inline, Page, RowItem, Icon, Modal, LoadingState } from '@/shared/ui';
import { texts } from '../texts';


export function WorkoutPage() {
  usePageTitle(texts.pageTitle);
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState<WorkoutDetails>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [weight, setWeight] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [technique, setTechnique] = useState<Exercise>();
  const [swap, setSwap] = useState(false);
  const openingSince = useRef<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const startedAt = openingSince.current ?? performance.now();
    openingSince.current = startedAt;
    let timer: number | undefined;

    function finishOpening(showOutcome: () => void) {
      if (controller.signal.aborted) return;
      timer = window.setTimeout(() => {
        openingSince.current = null;
        showOutcome();
      }, Math.max(0, minimumLoadingMs - (performance.now() - startedAt)));
    }

    function handleError(cause: unknown) {
      finishOpening(() => {
        if (cause instanceof ProgrammeRequestError && cause.status === 401) {
          navigate(routes.login, { replace: true });
        } else {
          setError(cause instanceof Error ? cause.message : texts.openingError);
        }
      });
    }

    setError('');
    setAmount(null);
    setWeight(null);
    if (sessionId) {
      getWorkout(sessionId, controller.signal)
        .then((workout) => finishOpening(() => setResult(workout)))
        .catch(handleError);
    } else {
      getCurrentProgramme(controller.signal).then((programme) => {
        const next = programme?.sessions.find((session) => !session.completed_at && session.items.length > 0);
        if (controller.signal.aborted) return;
        if (next) navigate(routes.workoutSession(next.id), { replace: true });
        else finishOpening(() => navigate(routes.home, { replace: true }));
      }).catch(handleError);
    }
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [navigate, sessionId]);

  const restUntil = result?.rest_until ?? null;
  const now = useNow(restUntil !== null, 500);
  const rest = restUntil === null ? 0 : Math.max(0, Math.ceil((restUntil - now) / 1000));

  async function perform(action: () => Promise<WorkoutDetails>) {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      setResult(await action());
      setAmount(null);
      setWeight(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : texts.saveError);
    } finally {
      setPending(false);
    }
  }

  if (!result || String(result.id) !== sessionId) {
    return <Page>{error
      ? <p role="alert">{error} <Link to={routes.home}>{texts.backToProgramme}</Link></p>
      : <LoadingState message={texts.openingWorkout} />}</Page>;
  }

  const current = result.items.find((item) =>
    result.sets_done.filter((fact) => fact.position === item.position).length < item.sets,
  );
  const totalSets = result.items.reduce((total, item) => total + item.sets, 0);
  const completed = result.sets_done.length;
  const choices = current && !result.sets_done.some((fact) => fact.position === current.position)
    ? result.alternatives[current.position] ?? [] : [];
  const load = current?.adjustable_load ? weight ?? (current.load_kg == null ? '' : String(current.load_kg)) : '';
  const validLoad = load === '' || (Number(load) > 0 && Number(load) <= 999.99 && /^\d+(\.\d{1,2})?$/.test(load));
  const workoutKey = String(result.id);

  return (
    <Page className="rise">
      <Link className="link" to={routes.home}>{texts.backToProgramme}</Link>
      <h1 className="h1">{result.title}</h1>
      <p className="small muted">{texts.sessionDetails(result.week, result.day, result.venue_name)}</p>
      {error && <p role="alert">{error}</p>}
      <section className="card col g8">
        <h2 className="h3">{texts.planZanyatiya}</h2>
        <p>{texts.razminka5Minut}</p>
        {result.items.map((item) => (
          <RowItem key={item.position}>
            <b className="grow">{item.name}</b>
            <span>{item.sets}{texts.multiplySign}{exerciseTarget(item)}{texts.otdykh}{item.rest_seconds}{texts.s}{item.load_kg != null && texts.kg(item.load_kg)}</span>
          </RowItem>
        ))}
        {result.warnings.length > 0 && <ul>{result.warnings.map((warning, i) => <li key={i}>{warning}</li>)}</ul>}
      </section>
      {result.completed_at ? (
        <section className="card">{texts.completedSession(completed, totalSets, result.rpe)}</section>
      ) : !result.workout_id ? (
        <button className="btn primary lg" type="button" disabled={pending || !result.items.length}
          onClick={() => void perform(() => startWorkout(workoutKey))}>{texts.startWorkout}</button>
      ) : (
        <>
          <p role="status">{texts.setProgress(completed, totalSets)}</p>
          {current && (
            <section className="card col g8">
              <h2 className="h3">{current.name}</h2>
              {rest > 0 && (
                <Inline className="wrap g8">
                  <span>{texts.restCountdown(rest)}</span>
                  <button className="btn ghost" type="button" onClick={() => void perform(() => skipWorkoutRest(workoutKey))}>{texts.skipRest}</button>
                </Inline>
              )}
              <label>
                {current.unit === 'seconds' ? texts.sekundVPodkhode : texts.povtoreniyVPodkhode}
                <input className="input" type="number" min={1} max={3600}
                  value={amount ?? current.target_min} onChange={(event) => setAmount(Number(event.target.value))} />
              </label>
              {current.adjustable_load && (
                <label>{texts.otyagoschenieKg}<input className="input" type="number" min={0.01} max={999.99} step="0.01"
                    value={load} onChange={(event) => setWeight(event.target.value)} />
                </label>
              )}
              <Inline className="wrap g8">
                <button className="btn primary" type="button"
                  disabled={pending || rest > 0 || !validLoad || !Number.isInteger(amount ?? current.target_min) || (amount ?? current.target_min) < 1 || (amount ?? current.target_min) > 3600}
                  onClick={() => void perform(async () => {
                    const facts = result.sets_done.filter((fact) => fact.position === current.position);
                    const number = Array.from({ length: current.sets }, (_, index) => index + 1)
                      .find((index) => !facts.some((fact) => fact.set_number === index))!;
                    return saveWorkoutSet(workoutKey, current.position, number, amount ?? current.target_min,
                      load === '' ? undefined : Number(load));
                  })}>{texts.recordSet}</button>
                <button className="btn ghost" type="button" onClick={() => {
                  void loadExercise(current.exercise_id).then(setTechnique).catch(() => setError(texts.neUdalosZagruzitTekhniku));
                }}>{texts.technique}</button>
                <button className="btn ghost" type="button" disabled={pending || !choices.length}
                  onClick={() => setSwap(true)}><Icon name="swap" size="s" />{texts.zamenitUprazhnenie}</button>
              </Inline>
            </section>
          )}
          {completed > 0 && <Link className="btn accent lg" to={routes.rateSession(result.id)}>{texts.otsenitIZavershit}</Link>}
        </>
      )}
      {technique && (
        <Modal title={technique.name} onClose={() => setTechnique(undefined)}>
          <ExerciseIllustration exercise={technique} />
          <ol>{technique.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
        </Modal>
      )}
      {swap && current && (
        <Modal title={texts.zamenitUprazhnenie} onClose={() => setSwap(false)}>
          {choices.map((choice) => (
            <button className="btn ghost" key={choice.id} type="button" disabled={pending}
              onClick={() => {
                setSwap(false);
                void perform(() => swapWorkoutExercise(workoutKey, current.position, choice.id));
              }}>{choice.name}</button>
          ))}
        </Modal>
      )}
    </Page>
  );
}

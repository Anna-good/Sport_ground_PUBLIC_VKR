import { Inline, Page } from '@/shared/ui';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { finishWorkout, getWorkout, type WorkoutDetails } from '@/entities/workout';

import { routes } from '@/shared/config';
import { usePageTitle } from '@/shared/lib';
import { texts } from '../texts';

export function RatePage() {
  usePageTitle(texts.otsenkaTyazhesti);
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState<WorkoutDetails>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [rpe, setRpe] = useState(7);

  useEffect(() => {
    if (!sessionId) return;
    const controller = new AbortController();
    getWorkout(sessionId, controller.signal).then(setResult).catch((cause: Error) => {
      if (!controller.signal.aborted) setError(cause.message);
    });
    return () => controller.abort();
  }, [sessionId]);

  if (!sessionId) return <Navigate to={routes.workout} replace />;
  if (result?.completed_at) return <Navigate to={routes.workoutSession(sessionId)} replace />;

  return (
    <Page className="rise">
      <h1 className="h1">{texts.kakProshloZanyatie}</h1>
      {error && <p role="alert">{error}</p>}
      {result && (
        <section className="card col g8">
          <h2 className="h3">{result.title}</h2>
          <p>{texts.podkhodov}{result.sets_done.length}{texts.separator}{result.venue_name}</p>
          <label>{texts.otsenkaTyazhestiOt1Do10}<select className="input" value={rpe} onChange={(event) => setRpe(Number(event.target.value))}>
              {Array.from({ length: 10 }, (_, index) => index + 1).map((value) =>
                <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <Inline className="wrap g8">
            <button type="button" className="btn primary" disabled={pending || !result.sets_done.length}
              onClick={() => {
                setPending(true);
                setError('');
                void finishWorkout(sessionId, rpe).then(() => navigate(routes.home, { replace: true }))
                  .catch((cause: Error) => setError(cause.message)).finally(() => setPending(false));
              }}>{texts.sokhranitRezultat}</button>
            <Link className="btn ghost" to={routes.workoutSession(sessionId)}>{texts.kZanyatiyu}</Link>
          </Inline>
        </section>
      )}
    </Page>
  );
}

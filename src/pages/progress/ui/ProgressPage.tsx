import { useEffect, useState } from 'react';
import { SessionPrompt } from '@/widgets/sessionPrompt';
import { getLocalWorkoutHistory, getWorkoutHistory, mergeWorkoutHistory, ProgrammeRequestError, type WorkoutHistoryEntry } from '@/entities/workout';
import { WorkoutJournal } from '@/widgets/workoutJournal';
import { syncEvent } from '@/shared/offline';
import { usePageTitle } from '@/shared/lib';
import { Inline, Page, SegmentedControl, BarChart, LoadingState } from '@/shared/ui';
import { texts } from '../texts';

const periods = [[7, texts.nedelya], [30, texts.mesyats], [90, texts.triMesyatsa]] as const;

export function ProgressPage() {
  usePageTitle(texts.progress);
  const [days, setDays] = useState<number>(30);
  const [history, setHistory] = useState<WorkoutHistoryEntry[]>();
  const [error, setError] = useState('');
  const [guest, setGuest] = useState(false);
  const [exercise, setExercise] = useState('');

  useEffect(() => {
    let active = true;
    let unauthorized = false;
    let controller: AbortController | undefined;

    function loadLocal() {
      void getLocalWorkoutHistory().then((data) => {
        if (active && !unauthorized && data) setHistory((previous) => mergeWorkoutHistory(previous ?? [], data));
      }).catch(() => {});
    }

    function refresh() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      void getWorkoutHistory(request.signal).then((data) => {
        if (request.signal.aborted) return;
        unauthorized = false;
        setHistory((previous) => mergeWorkoutHistory(data, previous?.filter((entry) => entry.onDevice) ?? []));
        setError('');
        setGuest(false);
      }).catch((cause: unknown) => {
        if (request.signal.aborted) return;
        if (cause instanceof ProgrammeRequestError && cause.status === 401) {
          unauthorized = true;
          setHistory(undefined);
          setGuest(true);
        } else {
          setError(texts.neUdalosZagruzitZhurnal);
        }
      });
    }

    function onUpdate(event: Event) {
      const detail = (event as CustomEvent<{ sent: boolean }>).detail;
      if (!detail) loadLocal();
      if (detail?.sent) refresh();
    }

    loadLocal();
    refresh();
    window.addEventListener(syncEvent, onUpdate);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    return () => {
      active = false;
      controller?.abort();
      window.removeEventListener(syncEvent, onUpdate);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
    };
  }, []);

  const showLoading = !history && !guest && !error;
  const entries = history?.filter((item) => Date.parse(item.completed_at) >= Date.now() - days * 86_400_000) ?? [];
  const rated = entries.reduce((sum, entry) => sum + entry.rpe, 0);
  const exercises = new Map(entries.flatMap((entry) => entry.metrics.map((item) => [item.id, item.name] as const)));
  const selected = exercises.has(exercise) ? exercise : exercises.keys().next().value;
  const series = entries.flatMap((entry) => {
    const metric = entry.metrics.find((item) => item.id === selected);
    return metric ? [{ ...metric, date: entry.completed_at }] : [];
  }).slice(0, 8).reverse();
  const dateLabel = (at: string) => new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  const buckets = Array.from({ length: Math.ceil(days / 7) }, (_, index) => {
    const now = Date.now();
    const end = now - index * 7 * 86_400_000;
    const start = Math.max(now - days * 86_400_000, end - 7 * 86_400_000);
    return { label: dateLabel(new Date(start).toISOString()),
      count: entries.filter((entry) => {
        const date = Date.parse(entry.completed_at);
        return date >= start && (index === 0 ? date <= end : date < end);
      }).length,
    };
  }).reverse();
  const activeWeeks = buckets.filter((week) => week.count > 0).length;

  return (
    <Page className="rise">
      <h1 className="h1">{texts.progress}</h1>
      {!showLoading && guest && <SessionPrompt message={texts.guestPrompt} />}
      {!showLoading && error && <p role="alert">{error}</p>}
      {showLoading && <LoadingState message={texts.zagruzhaemZhurnal} />}
      {!showLoading && history && (
        <>
          <SegmentedControl role="group" aria-label={texts.period}>
            {periods.map(([value, label]) => (
              <button type="button" key={value} aria-pressed={days === value}
                className={days === value ? 'on' : ''} onClick={() => setDays(value)}>{label}</button>
            ))}
          </SegmentedControl>
          <Inline className="wrap g8">
            <span className="tag">{texts.trenirovok}{entries.length}</span>
            {entries.length > 0 && <span className="tag">{texts.srednyayaTyazhest}{(rated / entries.length).toFixed(1)}{texts.iz10}</span>}
          </Inline>
          <section className="card col g8">
            <h2 className="h3">{texts.regulyarnost}</h2>
            <p>{texts.nedelSTrenirovkami}{activeWeeks}{texts.iz}{buckets.length}</p>
            <BarChart values={buckets.map((week) => week.count)} labels={buckets.map((week) => week.label)}
              ariaLabel={texts.chisloZavershyonnykhTrenirovokPoNedelyam} />
          </section>
          {series.length > 0 && (
            <section className="card col g8">
              <h2 className="h3">{texts.rezultatyPoUprazhneniyam}</h2>
              <label className="col g16">
                <span>{texts.uprazhnenie}</span>
                <select className="input" value={selected} onChange={(event) => setExercise(event.target.value)}>
                  {Array.from(exercises, ([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <p>{texts.luchshiyPodkhodZaZanyatie}{series[0].unit === 'seconds' ? texts.sekundy : texts.povtoreniya}</p>
              <BarChart values={series.map((entry) => entry.best)} labels={series.map((entry) => dateLabel(entry.date))}
                ariaLabel={texts.rezultatLuchshegoPodkhodaPoZanyatiyam} />
            </section>
          )}
          <WorkoutJournal entries={entries} />
        </>
      )}
    </Page>
  );
}

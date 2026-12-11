import { Inline, Page, LoadingState } from '@/shared/ui';
import { useEffect, useState } from 'react';
import { Link, useLocation, useOutletContext } from 'react-router-dom';
import { getCurrentProgramme, prepareTrainingOffline, ProgrammeRequestError, type Programme } from '@/entities/workout';
import { TodayPlan } from '@/widgets/todayPlan';
import { WeekPlan } from '@/widgets/weekPlan';
import { SessionPrompt } from '@/widgets/sessionPrompt';
import { syncEvent } from '@/shared/offline';
import { routes } from '@/shared/config';
import { usePageTitle, useMinimumLoading } from '@/shared/lib';
import { texts } from '../texts';
import { HomeDate } from './HomeDate';

export function HomePage() {
  const displayName = useOutletContext<string | null>();
  usePageTitle(texts.glavnaya);
  const { state } = useLocation();
  const changes: string[] = state?.venueChanges ?? [];
  const [programme, setProgramme] = useState<Programme | null>();
  const [error, setError] = useState('');
  const [guest, setGuest] = useState(false);
  const [prepared, setPrepared] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [prepareError, setPrepareError] = useState('');

  async function prepare() {
    setPreparing(true);
    setPrepareError('');
    try {
      if (!await prepareTrainingOffline()) throw new Error();
      if ('serviceWorker' in navigator) {
        const worker = await navigator.serviceWorker.getRegistration();
        if (!worker?.active) await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) => setTimeout(() => reject(new Error()), 10_000)),
        ]);
      } else {
        throw new Error();
      }
      setPrepared(true);
    } catch {
      setPrepareError(texts.neUdalosPodgotovitOflaynRezhimProverte);
    } finally {
      setPreparing(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    function load(event?: Event) {
      if (event && !(event as CustomEvent).detail?.sent) return;
      getCurrentProgramme(controller.signal).then((current) => {
        if (controller.signal.aborted) return;
        setProgramme(current);
        if (current && navigator.onLine) void prepareTrainingOffline(controller.signal).catch(() => {});
      }).catch((cause: unknown) => {
      if (controller.signal.aborted) return;
      if (cause instanceof ProgrammeRequestError && cause.status === 401) {
        setGuest(true);
        setProgramme(null);
      } else {
        setError(texts.neUdalosZagruzitProgrammu);
      }
      });
    }
    load();
    window.addEventListener(syncEvent, load);
    return () => {
      window.removeEventListener(syncEvent, load);
      controller.abort();
    };
  }, []);

  const showLoading = useMinimumLoading(!error && programme === undefined);
  const next = programme?.sessions.find((session) => !session.completed_at && session.items.length > 0);
  return (
    <Page>
      <header className="col g8">
        <HomeDate />
        {displayName && <p className="h3">{texts.greeting(displayName)}</p>}
        <h1 className="h1">{texts.moyaProgramma}</h1>
      </header>
      {!showLoading && error && <p role="alert">{error}</p>}
      {showLoading && <LoadingState message={texts.zagruzhaemProgrammu} />}
      {!showLoading && guest && <SessionPrompt message={texts.voyditeChtobyOtkrytSvoyuProgrammu} />}
      {!showLoading && programme === null && !guest && (
        <section className="card col g8">
          <p>{texts.vyberiteProverennuyuPloschadkuChtobySostavitPlan}</p>
          <Link className="btn primary" to={routes.venues + '?verified=1'}>
            {texts.vybratPloschadku}
          </Link>
        </section>
      )}
      {!showLoading && programme && (
        <>
          <section className="card col g8">
            <h2 className="h3">{programme.venue_name}</h2>
            <Inline className="wrap g8">
              {next && <Link className="btn primary" to={routes.workoutSession(next.id)}>{texts.otkrytZanyatie}</Link>}
              <Link className="btn ghost" to={routes.venues + '?verified=1'}>
                {!next ? texts.nachatNovyyTsikl : texts.smenitPloschadku}
              </Link>
            </Inline>
          </section>
          <Inline className="wrap g8">
            <button className="btn ghost" type="button" disabled={preparing || prepared} onClick={() => void prepare()}>
              {preparing ? texts.sokhranyaem : prepared ? texts.dostupnoBezInterneta : texts.sokhranitDlyaOflaynTrenirovki}
            </button>
            {prepareError && <p role="status">{prepareError}</p>}
          </Inline>
          {changes.length > 0 && (
            <section className="card col g8" role="status">
              <h2 className="h3">{texts.izmeneniyaProgrammy}</h2>
              <ul>{changes.map((change, i) => <li key={i}>{change}</li>)}</ul>
            </section>
          )}
          {next && <TodayPlan session={next} />}
          <WeekPlan programme={programme} />
        </>
      )}
    </Page>
  );
}

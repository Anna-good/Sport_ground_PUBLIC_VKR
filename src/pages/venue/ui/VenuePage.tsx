import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { loadExercises, type Exercise } from '@/entities/exercise';
import { equipmentLabels, venueRequest, VenueRequestError, type CatalogVenue } from '@/entities/venue';
import { ReportVenueChange } from '@/features/reportVenueChange';
import { TrainHereButton } from '@/features/selectVenue';
import { routes } from '@/shared/config';
import { usePageTitle, useMinimumLoading } from '@/shared/lib';
import { Grid, Inline, Page, Icon, LoadingState } from '@/shared/ui';
import { texts } from '../texts';

export function VenuePage() {
  const { id } = useParams();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    loadExercises(controller.signal).then(setExercises).catch(() => {});
    return () => controller.abort();
  }, []);
  const [result, setResult] = useState<{ id: string; venue?: CatalogVenue; status?: number }>();
  const current = result?.id === id ? result : undefined;
  const venue = current?.venue;
  usePageTitle(venue?.name ?? texts.ploschadka);

  useEffect(() => {
    if (!id || !/^\d+$/.test(id)) return;
    const controller = new AbortController();
    venueRequest<CatalogVenue>('/' + id, controller.signal)
      .then((venue) => { if (!controller.signal.aborted) setResult({ id, venue }); })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({ id, status: error instanceof VenueRequestError ? error.status : 500 });
        }
      });
    return () => controller.abort();
  }, [id]);

  const showLoading = useMinimumLoading(Boolean(id && /^\d+$/.test(id) && !current));
  if (showLoading) return <LoadingState message={texts.zagruzhaemPloschadku} />;
  if (!id || !/^\d+$/.test(id) || current?.status === 404) {
    return <Navigate to={routes.error('404')} replace />;
  }
  if (!venue) return <p role="alert">{texts.neUdalosZagruzitPloschadku}<Link to={routes.venues}>{texts.kSpisku}</Link></p>;

  const equipment = venue.equipment.map((code) => venue.equipment_labels?.[code] ?? equipmentLabels[code] ?? code);
  const available = exercises.filter((exercise) => exercise.equipment_codes?.length &&
    exercise.equipment_codes.every((code) => venue.equipment.includes(code)
      || (code === 'parallel_bars' && venue.equipment.includes('double_parallel_bars'))));
  const bodyweight = exercises.filter((exercise) => exercise.categories.includes(texts.bezOborudovaniya));

  return (
    <Page className="rise">
      <Inline className="between wrap">
        <Link className="btn ghost sm" to={routes.venues}><Icon name="back" size="s" />{texts.kPloschadkam}</Link>
        <span className={venue.status === 'verified' ? 'tag pri' : 'tag warn'}>
          {venue.status === 'verified' ? texts.proverenaAdministratorom : texts.eschyoNeProverenaAdministratorom}
        </span>
      </Inline>
      <h1 className="h1">{venue.name}</h1>
      <Grid className="gs">
        <section className="card col g8">
          <h2 className="h3">{texts.oborudovanie}</h2>
          {equipment.length ? (
            <ul>{equipment.map((name) => <li key={name}>{name}</li>)}</ul>
          ) : <p>{texts.oborudovanieUtochnyaetsya}</p>}
        </section>

        <section className="card col g8">
          <h2 className="h3">{texts.uprazhneniyaNaPloschadke}</h2>
          <Inline className="wrap g8">
            {available.map((exercise) => (
              <Link className="chip" key={exercise.id} to={routes.exercise(exercise.id)}>{exercise.name}</Link>
            ))}
          </Inline>
          <h3 className="small muted">{texts.bezOborudovaniya}</h3>
          <Inline className="wrap g8">
            {bodyweight.map((exercise) => (
              <Link className="chip" key={exercise.id} to={routes.exercise(exercise.id)}>{exercise.name}</Link>
            ))}
          </Inline>
          <TrainHereButton venueId={venue.id} verified={venue.status === 'verified'} />
        </section>
      </Grid>
      <ReportVenueChange venueId={venue.id} />
    </Page>
  );
}

import { Card, Grid, Page, LoadingState } from '@/shared/ui';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExerciseCard, loadExercises, type Exercise } from '@/entities/exercise';
import { ExerciseFilterBar, useExerciseFilter } from '@/features/filterExercises';
import { usePageTitle, useMinimumLoading } from '@/shared/lib';
import { texts } from '../texts';

export function ExercisesPage() {
  usePageTitle(texts.uprazhneniya);
  const [params] = useSearchParams();
  const [exercises, setExercises] = useState<Exercise[]>();
  const [error, setError] = useState('');
  const { query, setQuery, category, setCategory, list } = useExerciseFilter(exercises ?? [], params.get('q') ?? '');

  useEffect(() => {
    const controller = new AbortController();
    loadExercises(controller.signal).then(setExercises).catch((cause: Error) => {
      if (!controller.signal.aborted) setError(cause.message);
    });
    return () => controller.abort();
  }, []);

  const showLoading = useMinimumLoading(!exercises && !error);

  return (
    <Page className="rise">
      <div>
        <h1 className="h1" style={{ fontSize: 30 }}>{texts.uprazhneniya}</h1>
        <p className="muted mt6">{texts.tekhnikaMyshtsyINuzhnoeOborudovanie}</p>
      </div>
      <ExerciseFilterBar query={query} onQuery={setQuery} category={category} onCategory={setCategory} />
      {showLoading ? <LoadingState message={texts.zagruzhaemUprazhneniya} /> : error ? <p role="alert">{error}</p> : list.length === 0 ? (
        <Card className="col" style={{ gap: 6 }} role="status">
          <b>{texts.nichegoNeNaydeno}</b>
          <p className="small muted">{texts.izmeniteZaprosIliVyberiteDruguyuKategoriyu}</p>
        </Card>
      ) : (
        <Grid className="g4 keep2" aria-live="polite">
          {list.map((e) => (
            <ExerciseCard key={e.id} exercise={e} />
          ))}
        </Grid>
      )}
    </Page>
  );
}

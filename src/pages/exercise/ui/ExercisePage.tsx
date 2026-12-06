import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DifficultyDots, ExerciseIllustration, loadExercise, type Exercise } from '@/entities/exercise';
import { routes } from '@/shared/config';
import { usePageTitle, useMinimumLoading } from '@/shared/lib';
import { Metric, Card, Grid, Inline, Page, RowItem, Stack, Banner, Icon, LoadingState } from '@/shared/ui';
import { texts } from '../texts';

export function ExercisePage() {
  const { id } = useParams();
  const [result, setResult] = useState<{id: string; exercise?: Exercise; error?: string}>();
  const ex = result?.id === id ? result?.exercise : undefined;
  usePageTitle(ex?.name ?? texts.uprazhnenie);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    loadExercise(id, controller.signal).then((exercise) => setResult({ id, exercise })).catch((cause: Error) => {
      if (!controller.signal.aborted) setResult({ id, error: cause.message });
    });
    return () => controller.abort();
  }, [id]);
  const error = result?.id === id ? result?.error : undefined;
  const showLoading = useMinimumLoading(!ex && !error);
  if (showLoading) return <LoadingState message={texts.zagruzhaemUprazhnenie} />;
  if (error) return <Page><p role="alert">{error}</p><Link to={routes.exercises}>{texts.kUprazhneniyam}</Link></Page>;
  if (!ex) return null;

  return (
    <Page className="rise">
      <Link className="btn ghost sm" style={{ alignSelf: 'flex-start' }} to={routes.exercises}>
        <Icon name="back" size="s" />{texts.kUprazhneniyam}</Link>
      <Grid className="g2" style={{ alignItems: 'start' }}>
        <Stack style={{ gap: 16 }}>
          <ExerciseIllustration exercise={ex} />
          <Card className="col" style={{ gap: 10 }}>
            <h2 className="h3">{texts.tekhnikaVypolneniya}</h2>
            <ol className="col" style={{ gap: 10, margin: 0, padding: 0, listStyle: 'none' }}>
              {ex.steps.map((s, i) => (
                <li key={s} className="row g16" style={{ alignItems: 'flex-start' }}>
                  <span className="num" style={{ color: 'var(--pri)' }} aria-hidden="true">
                    {i + 1}
                  </span>
                  <p className="small">{s}</p>
                </li>
              ))}
            </ol>
          </Card>
        </Stack>
        <Stack style={{ gap: 16 }}>
          <div>
            <h1 className="h1" style={{ fontSize: 30 }}>
              {ex.name}
            </h1>
            <Inline className="wrap g8 mt12">
              <span className="tag pri">{ex.categories[0]}</span>
              {ex.muscleTags.map((m) => (
                <span key={m} className="tag">
                  {m}
                </span>
              ))}
              <span className="tag acc">{ex.equipment}</span>
            </Inline>
          </div>
          <Card className="row between">
            <div>
              <span className="small muted">{texts.slozhnost}</span>
              <Metric style={{ fontSize: 26 }}>
                {ex.difficulty} <span className="muted" style={{ fontSize: 15 }}>{texts.iz5}</span>
              </Metric>
            </div>
            <DifficultyDots level={ex.difficulty} />
          </Card>
          <Card className="col" style={{ gap: 10 }}>
            <h2 className="h3">{texts.varianty}</h2>
            <RowItem style={{ padding: '6px 0' }}>
              <span className="ico info">
                <Icon name="minus" size="s" />
              </span>
              <span className="grow">
                <span className="tiny muted">{texts.prosche}</span>
                <br />
                <b>{ex.easier}</b>
              </span>
            </RowItem>
            <RowItem style={{ padding: '6px 0' }}>
              <span className="ico acc">
                <Icon name="plus" size="s" />
              </span>
              <span className="grow">
                <span className="tiny muted">{texts.slozhnee}</span>
                <br />
                <b>{ex.harder}</b>
              </span>
            </RowItem>
          </Card>
          <Banner tone="warn" icon="alert">{texts.prekratiteUprazhneniePriBoliPrilozhenieNe}</Banner>
          <Link className="btn primary lg" to={routes.workout}>{texts.pereytiKTrenirovke}</Link>
        </Stack>
      </Grid>
    </Page>
  );
}

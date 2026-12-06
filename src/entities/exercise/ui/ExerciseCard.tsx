import { Inline } from '@/shared/ui';
import { Link } from 'react-router-dom';
import { routes } from '@/shared/config';
import type { Exercise } from '../model/exercise';
import { ExerciseIllustration } from './ExerciseIllustration';
import { DifficultyDots } from './DifficultyDots';

export function ExerciseCard({ exercise }: { exercise: Exercise }) {
  return (
    <Link to={routes.exercise(exercise.id)} className="card lift col" style={{ gap: 10, padding: 14 }}>
      <ExerciseIllustration exercise={exercise} thumbnail />
      <b>{exercise.name}</b>
      <span className="small muted">{exercise.muscles}</span>
      <Inline className="between wrap" style={{ gap: 8 }}>
        <DifficultyDots level={exercise.difficulty} />
        <span className="tag">{exercise.equipment}</span>
      </Inline>
    </Link>
  );
}

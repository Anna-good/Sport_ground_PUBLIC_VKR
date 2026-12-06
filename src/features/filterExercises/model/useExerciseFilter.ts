import { useMemo, useState } from 'react';
import { matchesExercise, type Exercise, type ExerciseCategory } from '@/entities/exercise';
import { texts } from '../texts';

/** Состояние поиска и категории в каталоге упражнений. */
export function useExerciseFilter(exercises: Exercise[], initialQuery = '') {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<'Все' | ExerciseCategory>(texts.vse);

  const list = useMemo(() => exercises.filter(
    (exercise) => (category === texts.vse || exercise.categories.includes(category)) && matchesExercise(exercise, query),
  ), [exercises, query, category]);

  return { query, setQuery, category, setCategory, list };
}

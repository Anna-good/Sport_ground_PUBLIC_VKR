import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { exercises, matchesExercise } from '@/entities/exercise';
import { routes } from '@/shared/config';
import { Icon } from '@/shared/ui';
import { texts } from '../texts';

/** Поле поиска в верхней панели: ведёт в каталог упражнений или площадок в зависимости от совпадений. */
export function GlobalSearch() {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = q.trim();
    if (!text) return;
    const hasExercise = exercises.some((exercise) => matchesExercise(exercise, text));
    navigate(hasExercise ? routes.exercisesSearch(text) : routes.venuesSearch(text));
    setQ('');
  };
  return (
    <form className="field onlyD" style={{ width: 300 }} onSubmit={onSubmit} role="search">
      <label className="sr" htmlFor="globalSearch">{texts.poisk}</label>
      <input
        id="globalSearch"
        className="input"
        style={{ minHeight: 46, paddingLeft: 44 }}
        placeholder={texts.naytiPloschadkuIliUprazhnenie}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
      />
      <span style={{ position: 'absolute', left: 14, top: 12, color: 'var(--muted)', pointerEvents: 'none' }}>
        <Icon name="search" />
      </span>
    </form>
  );
}

import { exerciseCategories, type ExerciseCategory } from '@/entities/exercise';
import { HorizontalScroll, SearchField } from '@/shared/ui';
import { texts } from '../texts';

interface Props {
  query: string;
  onQuery: (q: string) => void;
  category: 'Все' | ExerciseCategory;
  onCategory: (c: 'Все' | ExerciseCategory) => void;
}

export function ExerciseFilterBar({ query, onQuery, category, onCategory }: Props) {
  return (
    <>
      <SearchField label={texts.poiskUprazhneniya} placeholder={texts.nazvanieMyshtsyIliOborudovanie} value={query} onChange={onQuery} />
      <HorizontalScroll role="group" aria-label={texts.filtr}>
        {exerciseCategories.map((c) => (
          <button key={c} type="button" className={`chip${category === c ? ' on' : ''}`} aria-pressed={category === c} onClick={() => onCategory(c)}>
            {c}
          </button>
        ))}
      </HorizontalScroll>
    </>
  );
}

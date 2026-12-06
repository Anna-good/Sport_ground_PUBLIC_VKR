import { equipmentFilters, type EquipmentKind } from '@/entities/venue';
import { HorizontalScroll, Inline, Banner, Icon, SearchField } from '@/shared/ui';
import { texts } from '../texts';

interface Props {
  query: string;
  onQuery: (q: string) => void;
  filter: EquipmentKind | 'all';
  onFilter: (f: EquipmentKind | 'all') => void;
  near: boolean;
  onNear: (n: boolean) => void;
}

/** Поиск, кнопка «Рядом со мной» и чипы фильтра по оборудованию. */
export function VenueFilterBar({ query, onQuery, filter, onFilter, near, onNear }: Props) {
  return (
    <>
      <Inline className="wrap g8">
        <SearchField className="grow" style={{ minWidth: 220 }} label={texts.poiskPloschadki} placeholder={texts.adresIliNazvanie} value={query} onChange={onQuery} />
        <button
          type="button"
          className="btn ghost"
          aria-pressed={near}
          onClick={() => onNear(!near)}
          style={near ? { borderColor: 'var(--pri)', background: 'var(--priSoft)' } : undefined}
        >
          <Icon name="pin" size="s" />{texts.ryadomSoMnoy}</button>
      </Inline>

      {near && (
        <Banner tone="info" icon="info">{texts.demoGeolokatsiyaNeZaprashivaetsyaPloschadkiOtsortirovany}</Banner>
      )}

      <HorizontalScroll role="group" aria-label={texts.filtrPoOborudovaniyu}>
        {equipmentFilters.map((f) => (
          <button key={f.key} type="button" className={`chip${filter === f.key ? ' on' : ''}`} aria-pressed={filter === f.key} onClick={() => onFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </HorizontalScroll>
    </>
  );
}

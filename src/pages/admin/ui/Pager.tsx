import { texts } from '../texts';



export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  if (pages < 2) return null;
  return (
    <nav className="row wrap g8" aria-label={texts.stranitsy}>
      <button type="button" className="btn ghost" onClick={() => onPage(page - 1)} disabled={page <= 1}>{texts.nazad}</button>
      <span>{texts.stranitsa}{page}{texts.iz}{pages}</span>
      <button type="button" className="btn ghost" onClick={() => onPage(page + 1)} disabled={page >= pages}>{texts.dalee}</button>
    </nav>
  );
}

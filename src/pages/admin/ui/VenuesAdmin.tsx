import { useMinimumLoading } from '@/shared/lib';
import { Card, Inline, RowItem, LoadingState } from '@/shared/ui';
import { useCallback, useState, type FormEvent } from 'react';
import { adminApi, type Venue } from '../model/api';
import { useAdminData } from '../model/useAdminData';
import { ArchiveButton, Editor, Pager, Result } from './AdminCommon';
import { VenueEditor } from './VenueEditor';
import { texts } from '../texts';

export function VenuesAdmin() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<Venue | 'new'>();
  const [notice, setNotice] = useState('');
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);
  const equipment = useAdminData(adminApi.equipment);
  const pageLoader = useCallback((signal: AbortSignal) => adminApi.venues(query, page, archived, signal), [query, page, archived]);
  const venues = useAdminData(pageLoader);
  const update = (message: string) => { setNotice(message); setEditing(undefined); venues.reload(); };

  async function importFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get('file');
    if (!(file instanceof File) || file.size === 0) return;
    setImportError(''); setImporting(true);
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error(texts.razmerFaylaDolzhenBytNeBolshe);
      const payload: unknown = JSON.parse(await file.text());
      if (!Array.isArray(payload)) throw new Error(texts.faylDolzhenSoderzhatJsonMassivPloschadok);
      const result = await adminApi.importVenues(payload);
      form.reset();
      update(texts.importirovanoPloschadok + result.count);
    } catch (cause) {
      setImportError(cause instanceof SyntaxError ? texts.faylSoderzhitNekorrektnyyJson
        : cause instanceof Error ? cause.message : texts.importNeVypolnen);
    } finally {
      setImporting(false);
    }
  }

  const showLoading = useMinimumLoading(!venues.data && !venues.error);
  return (
    <>
      <Result notice={notice} error={venues.error || equipment.error} />
      <Inline className="wrap g8">
        <label>{texts.poiskPloschadki}<input className="input" maxLength={180} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
        </label>
        <label className="check"><input type="checkbox" checked={archived}
          onChange={(event) => { setArchived(event.target.checked); setPage(1); setEditing(undefined); }} />{texts.arkhiv}</label>
        <button type="button" className="btn primary" disabled={!equipment.data} onClick={() => setEditing('new')}>{texts.sozdatPloschadku}</button>
      </Inline>
      {editing && equipment.data && (
        <Editor title={editing === 'new' ? texts.novayaPloschadka : texts.redaktirovaniePloschadki} close={() => setEditing(undefined)}>
          <VenueEditor key={editing === 'new' ? 'new' : editing.id} venue={editing === 'new' ? undefined : editing}
            equipment={equipment.data} onSave={async (payload) => {
              await adminApi.saveVenue(payload, editing === 'new' ? undefined : editing.id);
              update(texts.ploschadkaSokhranena);
            }} />
        </Editor>
      )}
      <details className="card">
        <summary>{texts.importPloschadokIzJson}</summary>
        <form className="col g8 mt12" onSubmit={(event) => void importFile(event)}>
          <p>{texts.do1000NovykhPloschadokServerSopostavit}</p>
          <details>
            <summary>{texts.formatFayla}</summary>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify([{
              source_id: 'local:001', name: texts.novayaPloschadka, street: texts.lesnayaUlitsa,
              lat: 55.785, lng: 37.63, equipment: [texts.turnik, { code: texts.brusya, quantity: 2 }],
            }], null, 2)}</pre>
          </details>
          <label>{texts.jsonFayl}<input type="file" name="file" accept="application/json,.json" required /></label>
          <Result error={importError} />
          <button className="btn primary" disabled={importing}>{texts.importirovat}</button>
        </form>
      </details>
      {showLoading && <LoadingState message={texts.zagruzhaemPloschadki} />}
      {!showLoading && venues.data && (
        <>
          <p>{texts.vsegoPloschadok}{venues.data.total}</p>
          <Card className="col g8">
            {!venues.data.items.length && <p>{texts.ploschadkiNeNaydeny}</p>}
            {venues.data.items.map((venue) => (
              <RowItem className="wrap" key={venue.id}>
                <span className="grow"><b>{venue.name}</b><br />
                  <small>{texts.symbol2}{venue.id}{texts.separator}{venue.source_id}{texts.separator}{venue.archived_at ? texts.arkhiv : !venue.is_active ? texts.skryta : venue.status === 'verified' ? texts.proverena : texts.neProverena}</small>
                </span>
                {!venue.archived_at && (
                  <>
                    <button className="btn ghost sm" type="button" disabled={!equipment.data} onClick={() => setEditing(venue)}>{texts.redaktirovat}</button>
                    <ArchiveButton name={venue.name} archive={async () => {
                      await adminApi.archive('venues', venue.id); update(texts.ploschadkaArkhivirovana);
                    }} />
                  </>
                )}
              </RowItem>
            ))}
          </Card>
          <Pager page={venues.data.page} pages={venues.data.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}

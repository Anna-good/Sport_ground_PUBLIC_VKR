import { useMinimumLoading } from '@/shared/lib';
import { Inline, RowItem, LoadingState } from '@/shared/ui';
import { useState, type FormEvent } from 'react';
import { adminApi, type Equipment } from '../model/api';
import { useAdminData } from '../model/useAdminData';
import { ArchiveButton, Editor, Result } from './AdminCommon';
import { texts } from '../texts';

export function EquipmentAdmin() {
  const directory = useAdminData(adminApi.equipment);
  const [editing, setEditing] = useState<Equipment | 'new'>();
  const [showArchive, setShowArchive] = useState(false);
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState('');
  const [pending, setPending] = useState(false);

  function open(record: Equipment | 'new') { setEditing(record); setSaveError(''); }
  function complete(message: string) { setNotice(message); setEditing(undefined); directory.reload(); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true); setSaveError('');
    try {
      await adminApi.saveEquipment({ code: String(form.get('code')).trim(), name: String(form.get('name')).trim() }, editing !== 'new');
      complete(texts.tipOborudovaniyaSokhranyon);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : texts.neUdalosSokhranitTipOborudovaniya);
    } finally {
      setPending(false);
    }
  }

  const items = directory.data?.filter((item) => Boolean(item.archived_at) === showArchive);

  const showLoading = useMinimumLoading(!directory.data && !directory.error);
  return (
    <>
      <Result error={directory.error} notice={notice} />
      {showLoading && <LoadingState message={texts.loadingEquipment} />}
      <Inline className="wrap g8">
        <button type="button" className="btn primary" onClick={() => open('new')}>{texts.sozdatTipOborudovaniya}</button>
        <label className="check"><input type="checkbox" checked={showArchive} onChange={(event) => setShowArchive(event.target.checked)} />{texts.arkhiv}</label>
      </Inline>
      {editing && (
        <Editor title={editing === 'new' ? texts.novyyTipOborudovaniya : texts.redaktirovanieOborudovaniya} close={() => setEditing(undefined)}>
          <form className="col g8" key={editing === 'new' ? 'new' : editing.code} onSubmit={(event) => void submit(event)}>
            <label>{texts.kod}<input className="input" name="code" required maxLength={64} pattern="[a-z][a-z0-9_\-]*"
              defaultValue={editing === 'new' ? '' : editing.code} readOnly={editing !== 'new'} /></label>
            <label>{texts.nazvanie}<input className="input" name="name" required maxLength={180} defaultValue={editing === 'new' ? '' : editing.name} /></label>
            <Result error={saveError} />
            <button className="btn primary" disabled={pending}>{texts.sokhranitTip}</button>
          </form>
        </Editor>
      )}
      {!showLoading && items && (
        <section className="card col g8">
          {!items.length && <p>{texts.tipyOborudovaniyaNeNaydeny}</p>}
          {items.map((item) => (
            <RowItem className="wrap" key={item.code}>
              <span className="grow"><b>{item.name}</b><br /><small>{item.code}</small></span>
              {!item.archived_at && (
                <>
                  <button type="button" className="btn ghost sm" onClick={() => open(item)}>{texts.redaktirovat}</button>
                  <ArchiveButton name={item.name} archive={async () => {
                    await adminApi.archive('equipment', item.code); complete(texts.tipOborudovaniyaArkhivirovan);
                  }} />
                </>
              )}
            </RowItem>
          ))}
        </section>
      )}
    </>
  );
}

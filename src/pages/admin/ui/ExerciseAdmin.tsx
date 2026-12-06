import { useMinimumLoading } from '@/shared/lib';
import { Inline, RowItem, LoadingState } from '@/shared/ui';
import { useState } from 'react';
import { adminApi, type Exercise } from '../model/api';
import { useAdminData } from '../model/useAdminData';
import { ArchiveButton, Editor, Result } from './AdminCommon';
import { ExerciseEditor } from './ExerciseEditor';
import { texts } from '../texts';

export function ExerciseAdmin() {
  const directory = useAdminData(adminApi.exercises);
  const equipment = useAdminData(adminApi.equipment);
  const [editing, setEditing] = useState<Exercise | 'new'>();
  const [archived, setArchived] = useState(false);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const complete = (message: string) => { setEditing(undefined); setNotice(message); directory.reload(); };
  const matches = directory.data?.items.filter((item) => Boolean(item.archived_at) === archived &&
    (item.name + ' ' + item.id).toLowerCase().includes(search.trim().toLowerCase()));

  const showLoading = useMinimumLoading(!directory.data && !directory.error);
  return (
    <>
      <Result error={directory.error || equipment.error} notice={notice} />
      {showLoading && <LoadingState message={texts.loadingExercises} />}
      <Inline className="wrap g8">
        <label>{texts.poiskUprazhneniya}<input className="input" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label className="check"><input type="checkbox" checked={archived} onChange={(event) => setArchived(event.target.checked)} />{texts.arkhiv}</label>
        <button type="button" className="btn primary" disabled={!directory.data || !equipment.data} onClick={() => setEditing('new')}>{texts.sozdatUprazhnenie}</button>
      </Inline>
      {editing && directory.data && equipment.data && (
        <Editor title={editing === 'new' ? texts.novoeUprazhnenie : texts.redaktirovanieUprazhneniya} close={() => setEditing(undefined)}>
          <ExerciseEditor key={editing === 'new' ? 'new' : editing.id} record={editing === 'new' ? undefined : editing}
            directory={directory.data} equipment={equipment.data} onSave={async (payload) => {
              await adminApi.saveExercise(payload, editing !== 'new');
              complete(texts.uprazhnenieSokhraneno);
            }} />
        </Editor>
      )}
      {!showLoading && matches && (
        <section className="card col g8">
          {!matches.length && <p>{texts.uprazhneniyaNeNaydeny}</p>}
          {matches.map((item) => (
            <RowItem className="wrap" key={item.id}>
              <span className="grow"><b>{item.name}</b><br /><small>{item.id}{texts.slozhnost}{item.difficulty}</small></span>
              {!item.archived_at && (
                <>
                  <button type="button" className="btn ghost sm" disabled={!equipment.data} onClick={() => setEditing(item)}>{texts.redaktirovat}</button>
                  <ArchiveButton name={item.name} archive={async () => {
                    await adminApi.archive('exercises', item.id); complete(texts.uprazhnenieArkhivirovano);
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

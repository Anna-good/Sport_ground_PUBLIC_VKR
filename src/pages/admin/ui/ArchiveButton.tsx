import { useState } from 'react';
import { Inline, Modal } from '@/shared/ui';
import { Result } from './Result';
import { texts } from '../texts';

export function ArchiveButton({ name, archive }: { name: string; archive: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  return (
    <>
      <button className="btn ghost sm" type="button" onClick={() => setOpen(true)}>{texts.arkhivirovat}</button>
      {open && (
        <Modal title={texts.arkhivirovat2 + name + '»?'} onClose={() => { if (!working) setOpen(false); }}>
          <p>{texts.zapisIscheznetIzDeystvuyuschegoSpravochnikaIstoriya}</p>
          <Result error={error} />
          <Inline className="g8 mt12">
            <button type="button" className="btn danger" disabled={working} onClick={() => {
              setWorking(true); setError('');
              void archive().then(() => setOpen(false)).catch((cause: Error) => setError(cause.message))
                .finally(() => setWorking(false));
            }}>{texts.podtverditArkhivirovanie}</button>
            <button type="button" className="btn ghost" disabled={working} onClick={() => setOpen(false)}>{texts.otmena}</button>
          </Inline>
        </Modal>
      )}
    </>
  );
}

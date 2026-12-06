import { useState } from 'react';
import { Inline, Stack, Modal } from '@/shared/ui';
import { adminApi, reportKinds, type Report } from '../model/api';
import { Result } from './AdminCommon';
import { texts } from '../texts';

export function DecisionForm({ report, onClose, onDone }: { report: Report; onClose: () => void; onDone: (message: string) => void }) {
  const [note, setNote] = useState('');
  const [remaining, setRemaining] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function decide(decision: 'approved' | 'rejected') {
    const quantity = remaining === '' ? null : Number(remaining);
    if (decision === 'approved' && quantity !== null && (!Number.isInteger(quantity) || quantity < 0 || quantity > 1000)) {
      setError(texts.vvediteTseloeKolichestvoOt0Do);
      return;
    }
    setPending(true); setError('');
    try {
      await adminApi.decide(report.id, decision, note, decision === 'approved' ? quantity : null);
      onDone(decision === 'approved' ? texts.soobschenieOdobrenoOsnascheniePloschadkiObnovleno : texts.soobschenieOtkloneno);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : texts.neUdalosSokhranitReshenie);
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal title={texts.resheniePoSoobscheniyu + report.id} onClose={() => { if (!pending) onClose(); }}>
      <Stack className="g8">
        <p><b>{reportKinds[report.kind]}</b>{texts.separator}{report.equipment}{texts.separator}{report.venue}</p>
        <p>{texts.chisloDostupnykhSnaryadovVKataloge}{report.quantity ?? texts.neUkazano}</p>
        <label>{texts.skolkoDostupnykhSnaryadovOstanetsyaPosleIzmeneniya}<input type="number" className="input" min="0" max="1000" value={remaining}
            placeholder={texts.pustoPrimenitPraviloPoUmolchaniyu}
            onChange={(event) => setRemaining(event.target.value)} />
        </label>
        <p className="small muted">{texts.priIzvestnomKolichestvePoUmolchaniyuPribavitsya}</p>
        <label>{texts.kommentariyKResheniyu}<textarea className="input" maxLength={1500} value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        <Result error={error} />
        <Inline className="wrap g8">
          <button type="button" className="btn primary" disabled={pending} onClick={() => void decide('approved')}>{texts.odobritIObnovit}</button>
          <button type="button" className="btn danger" disabled={pending} onClick={() => void decide('rejected')}>{texts.otklonit}</button>
          <button type="button" className="btn ghost" disabled={pending} onClick={onClose}>{texts.otmena}</button>
        </Inline>
      </Stack>
    </Modal>
  );
}

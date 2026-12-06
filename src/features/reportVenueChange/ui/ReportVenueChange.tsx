import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthRequestError, authRequest, jsonBody } from '@/shared/api/authenticated';
import { routes } from '@/shared/config';
import { Inline, Banner, Icon, Modal } from '@/shared/ui';
import { texts } from '../texts';

const kinds = { broken: texts.snaryadSloman, removed: texts.snaryadDemontirovan, added: texts.poyavilsyaNovyySnaryad };
type Kind = keyof typeof kinds;
type Option = { code: string; name: string; present: boolean };

export function ReportVenueChange({ venueId }: { venueId: number }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>('broken');
  const [equipment, setEquipment] = useState('');
  const [comment, setComment] = useState('');
  const [result, setResult] = useState<number>();
  const [options, setOptions] = useState<Option[]>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [guest, setGuest] = useState(false);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    authRequest<Option[]>('/api/venues/' + venueId + '/report-equipment', { signal: controller.signal })
      .then(setOptions).catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setGuest(cause instanceof AuthRequestError && cause.status === 401);
        setError(cause instanceof Error ? cause.message : texts.neUdalosZagruzitOborudovanie);
      });
    return () => controller.abort();
  }, [open, venueId]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!equipment || pending) return;
    setPending(true);
    setError('');
    try {
      const report = await authRequest<{id: number}>('/api/venues/' + venueId + '/reports',
        jsonBody('POST', { kind, equipment_code: equipment, comment }));
      setOpen(false);
      setResult(report.id);
      setComment('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : texts.soobschenieNeOtpravleno);
    } finally {
      setPending(false);
    }
  }

  const available = options?.filter((item) => kind === 'added' || item.present);

  return (
    <>
      {result && (
        <Banner tone="ok" icon="check" title={texts.soobschenieOtpravleno} onClose={() => setResult(undefined)}>{texts.soobschenie}{result}{texts.ozhidaetProverki}</Banner>
      )}
      <section className="card col g8">
        <h2 className="h3">{texts.chtoToIzmenilos}</h2>
        <button type="button" className="btn ghost" onClick={() => {
          setKind('broken'); setEquipment(''); setOptions(undefined); setError(''); setGuest(false); setOpen(true);
        }}>
          <Icon name="flag" size="s" />{texts.soobschitObIzmenenii}</button>
      </section>
      {open && (
        <Modal title={texts.chtoIzmenilosNaPloschadke} onClose={() => { if (!pending) setOpen(false); }}>
          <form className="col g8" onSubmit={(event) => void send(event)}>
            <label>{texts.tipIzmeneniya}<select className="input" aria-label={texts.tipIzmeneniya} value={kind} onChange={(event) => {
                setKind(event.target.value as Kind); setEquipment('');
              }}>
                {Object.entries(kinds).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
              </select>
            </label>
            <label>{texts.snaryad}<select className="input" aria-label={texts.snaryad} value={equipment} required
                onChange={(event) => setEquipment(event.target.value)} disabled={!available?.length}>
                <option value="">{available ? texts.vyberiteSnaryad : texts.spisokNedostupen}</option>
                {available?.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            </label>
            {options && !available?.length && <p className="small muted">{texts.dlyaEtogoIzmeneniyaNetPodkhodyaschikhSnaryadov}</p>}
            <label>{texts.kommentariy}<textarea className="input" aria-label={texts.kommentariy} placeholder={texts.opishiteIzmenenieBezLichnykhDannykh} maxLength={1500} value={comment} onChange={(event) => setComment(event.target.value)} />
            </label>
            {error && <p role="alert">{error} {guest && <Link to={routes.login}>{texts.voyti}</Link>}</p>}
            <Inline className="wrap g8">
              <button type="submit" className="btn primary grow" disabled={pending || !equipment}>{texts.otpravit}</button>
              <button type="button" className="btn ghost" disabled={pending} onClick={() => setOpen(false)}>{texts.otmena}</button>
            </Inline>
          </form>
        </Modal>
      )}
    </>
  );
}

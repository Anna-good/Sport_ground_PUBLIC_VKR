import { Grid, Inline } from '@/shared/ui';
import { useState, type FormEvent } from 'react';
import { type Equipment, type Inventory, type Venue, type VenueInput } from '../model/api';
import { Result } from './AdminCommon';
import { texts } from '../texts';

export function VenueEditor({ venue, equipment, onSave }: {
  venue?: Venue; equipment: Equipment[]; onSave: (record: VenueInput) => Promise<void>;
}) {
  const [items, setItems] = useState<Inventory[]>(venue?.equipment.map(
    ({ code, quantity, operational, adjustable_load: adjustableLoad }) => ({ code, quantity, operational, adjustable_load: adjustableLoad }),
  ) ?? []);
  const [code, setCode] = useState('');
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const changeItem = (key: string, update: Partial<Inventory>) =>
    setItems((previous) => previous.map((item) => item.code === key ? { ...item, ...update } : item));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const get = (key: string) => String(fields.get(key) ?? '').trim();
    setActive(true); setError('');
    try {
      await onSave({
        name: get('name'), street: get('street') || null, address: get('address') || null,
        lat: Number(get('lat')), lng: Number(get('lng')),
        verification_source: get('source') || null, equipment: items,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : texts.neUdalosSokhranitPloschadku);
    } finally {
      setActive(false);
    }
  }

  return (
    <form className="col g8" onSubmit={(event) => void submit(event)}>
      <label>{texts.nazvanie}<input name="name" className="input" required maxLength={180} defaultValue={venue?.name} /></label>
      <label>{texts.ulitsa}<input name="street" className="input" maxLength={180} defaultValue={venue?.street ?? ''} /></label>
      <label>{texts.adres}<input name="address" className="input" maxLength={300} defaultValue={venue?.address ?? ''} /></label>
      <Grid className="g2">
        <label>{texts.shirota}<input name="lat" className="input" type="number" min="-90" max="90" step="any" required defaultValue={venue?.lat} /></label>
        <label>{texts.dolgota}<input name="lng" className="input" type="number" min="-180" max="180" step="any" required defaultValue={venue?.lng} /></label>
      </Grid>
      <label>{texts.istochnikProverkiOsnascheniya}<input name="source" className="input" maxLength={300}
          defaultValue={venue?.verified_source ?? ''} placeholder={texts.pustoEsliPloschadkaNeProverena} />
      </label>
      <fieldset className="col g8">
        <legend>{texts.osnaschenie}</legend>
        {items.map((item) => (
          <Inline key={item.code} className="wrap g8">
            <b>{equipment.find((entry) => entry.code === item.code)?.name ?? item.code}</b>
            <label>{texts.kolichestvo}<input className="input" type="number" min="1" max="1000"
              value={item.quantity ?? ''} placeholder={texts.neizvestno}
              onChange={(event) => changeItem(item.code, { quantity: event.target.value === '' ? null : Number(event.target.value) })} /></label>
            <label className="check"><input type="checkbox" checked={item.operational}
              onChange={(event) => changeItem(item.code, { operational: event.target.checked })} />{texts.dostupen}</label>
            <label className="check"><input type="checkbox" checked={item.adjustable_load}
              onChange={(event) => changeItem(item.code, { adjustable_load: event.target.checked })} />{texts.reguliruemyyVes}</label>
            <button className="btn ghost sm" type="button" onClick={() => setItems(items.filter((entry) => entry.code !== item.code))}>{texts.ubratIzOsnascheniya}</button>
          </Inline>
        ))}
        <Inline className="wrap g8">
          <label>{texts.dobavitTip}<select className="input" value={code} onChange={(event) => setCode(event.target.value)}>
              <option value="">{texts.vyberiteSnaryad}</option>
              {equipment.filter((entry) => !entry.archived_at && !items.some((item) => item.code === entry.code))
                .map((entry) => <option key={entry.code} value={entry.code}>{entry.name}</option>)}
            </select>
          </label>
          <button type="button" className="btn ghost" disabled={!code} onClick={() => {
            setItems([...items, { code, quantity: null, operational: true, adjustable_load: false }]); setCode('');
          }}>{texts.dobavitVOsnaschenie}</button>
        </Inline>
      </fieldset>
      <Result error={error} />
      <button type="submit" className="btn primary" disabled={active}>{active ? texts.sokhranyaem : texts.sokhranitPloschadku}</button>
    </form>
  );
}

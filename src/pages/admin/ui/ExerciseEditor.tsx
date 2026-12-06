import { Grid, Inline } from '@/shared/ui';
import { useState, type FormEvent } from 'react';
import { exerciseCategories } from '@/entities/exercise';
import { type Equipment, type Exercise, type ExerciseInput, type Exercises } from '../model/api';
import { Result } from './AdminCommon';
import { texts } from '../texts';

export function ExerciseEditor({ record, directory, equipment, onSave }: {
  record?: Exercise; directory: Exercises; equipment: Equipment[];
  onSave: (payload: ExerciseInput) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const get = (key: string) => String(fields.get(key) ?? '').trim();
    const selected = (key: string) => fields.getAll(key).map(String);
    setPending(true); setError('');
    try {
      await onSave({
        id: record?.id ?? get('id'), name: get('name'), categories: selected('category'),
        muscles: get('muscles').split(',').map((item) => item.trim()).filter(Boolean),
        equipment_codes: selected('equipment'), restriction_codes: selected('restriction'),
        pattern: get('pattern'), difficulty: Number(get('difficulty')),
        unit: get('unit') === 'seconds' ? 'seconds' : 'reps', tempo_seconds: Number(get('tempo')),
        easier_id: get('easier_id') || null, harder_id: get('harder_id') || null,
        easier: get('easier'), harder: get('harder'),
        steps: get('steps').split('\n').map((step) => step.trim()).filter(Boolean),
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : texts.neUdalosSokhranitUprazhnenie);
    } finally {
      setPending(false);
    }
  }

  const variants = directory.items.filter((item) => !item.archived_at && item.id !== record?.id);

  return (
    <form className="col g8" onSubmit={(event) => void submit(event)}>
      <label>{texts.identifikatorUprazhneniya}<input name="id" className="input" required pattern="[a-z][a-z0-9_\-]*" maxLength={80}
          defaultValue={record?.id} readOnly={Boolean(record)} placeholder={texts.naprimerWallPushups} />
      </label>
      <label>{texts.nazvanie}<input name="name" className="input" required maxLength={180} defaultValue={record?.name} /></label>
      <label>{texts.patternDvizheniya}<select name="pattern" className="input" required defaultValue={record?.pattern ?? ''}>
          <option value="">{texts.vyberitePattern}</option>
          {Object.entries(directory.patterns).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>{texts.kategorii}</legend>
        <Inline className="wrap g8">
          {exerciseCategories.filter((category) => category !== texts.vse).map((category) => (
            <label className="check" key={category}>
              <input type="checkbox" name="category" value={category} defaultChecked={record?.categories.includes(category)} />{category}
            </label>
          ))}
        </Inline>
      </fieldset>
      <label>{texts.myshtsyCherezZapyatuyuPervayaOsnovnaya}<input name="muscles" className="input" required defaultValue={record?.muscles.join(', ')} />
      </label>
      <fieldset>
        <legend>{texts.neobkhodimoeOborudovanie}</legend>
        <Inline className="wrap g8">
          {equipment.filter((item) => !item.archived_at || record?.equipment_codes.includes(item.code)).map((item) => (
            <label className="check" key={item.code}>
              <input type="checkbox" name="equipment" value={item.code} defaultChecked={record?.equipment_codes.includes(item.code)} />
              {item.name}{item.archived_at && texts.arkhiv2}
            </label>
          ))}
        </Inline>
      </fieldset>
      <fieldset>
        <legend>{texts.nesovmestimyeOgranicheniya}</legend>
        <Inline className="wrap g8">
          {directory.restrictions.map((item) => (
            <label className="check" key={item.code}>
              <input type="checkbox" name="restriction" value={item.code}
                defaultChecked={record?.restriction_codes.includes(item.code)} />{item.name}
            </label>
          ))}
        </Inline>
      </fieldset>
      <Grid className="g2">
        <label>{texts.slozhnost2}<input className="input" type="number" name="difficulty" min={1} max={5} required defaultValue={record?.difficulty ?? 1} /></label>
        <label>{texts.sekundNaPovtorenie}<input className="input" type="number" name="tempo" min={1} max={60} required defaultValue={record?.tempo_seconds ?? 3} /></label>
      </Grid>
      <label>{texts.edinitsa}<select name="unit" className="input" defaultValue={record?.unit ?? 'reps'}>
          <option value="reps">{texts.povtoreniya}</option><option value="seconds">{texts.sekundy}</option>
        </select>
      </label>
      {(['easier', 'harder'] as const).map((direction) => (
        <Grid className="g2" key={direction}>
          <label>{direction === 'easier' ? texts.svyazSBoleeProstym : texts.svyazSBoleeSlozhnym}
            <select name={direction + '_id'} className="input" defaultValue={record?.[direction === 'easier' ? 'easier_id' : 'harder_id'] ?? ''}>
              <option value="">{texts.bezSvyazi}</option>
              {variants.map((item) => <option key={item.id} value={item.id}>{item.name}{texts.slozhnost}{item.difficulty}</option>)}
            </select>
          </label>
          <label>{direction === 'easier' ? texts.podskazkaDlyaUproscheniya : texts.podskazkaDlyaUslozhneniya}
            <input name={direction} className="input" maxLength={300} defaultValue={record?.[direction]} />
          </label>
        </Grid>
      ))}
      <label>{texts.tekhnikaKazhdyyShagSNovoyStroki}<textarea name="steps" className="input" rows={5} required defaultValue={record?.steps.join('\n')} />
      </label>
      <Result error={error} />
      <button className="btn primary" disabled={pending}>{texts.sokhranitUprazhnenie}</button>
    </form>
  );
}

import { Field } from './layout';
import { useId, useState } from 'react';
import { Icon } from './Icon';
import { texts } from './texts';

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: 'current-password' | 'new-password';
  hint?: string;
  invalid?: boolean;
  describedBy?: string;
}

export function PasswordField({ label, value, onChange, placeholder, autoComplete, hint, invalid, describedBy }: Props) {
  const id = useId();
  const hintId = `${id}-hint`;
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <Field>
        <input
          id={id}
          className="input"
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ paddingRight: 56 }}
          aria-invalid={invalid || undefined}
          aria-describedby={[hint ? hintId : '', describedBy ?? ''].join(' ').trim() || undefined}
        />
        <button type="button" className="tog" onClick={() => setShow((s) => !s)} aria-label={show ? texts.skrytParol : texts.pokazatParol} aria-pressed={show}>
          <Icon name="eye" />
        </button>
      </Field>
      {hint && (
        <p className="hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
}

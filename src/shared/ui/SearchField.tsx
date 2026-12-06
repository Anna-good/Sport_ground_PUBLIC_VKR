import { Field } from './layout';
import { useId, type CSSProperties } from 'react';
import { Icon } from './Icon';

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  style?: CSSProperties;
  className?: string;
}

export function SearchField({ label, placeholder, value, onChange, style, className }: SearchFieldProps) {
  const id = useId();
  return (
    <Field className={className} style={style}>
      <label className="sr" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="input"
        type="search"
        style={{ paddingLeft: 46 }}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
      <span style={{ position: 'absolute', left: 14, top: 14, color: 'var(--muted)', pointerEvents: 'none' }}>
        <Icon name="search" />
      </span>
    </Field>
  );
}

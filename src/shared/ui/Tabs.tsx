import { HorizontalScroll } from './layout';
import { useRef, type KeyboardEvent } from 'react';

interface TabsProps {
  label: string;
  tabs: string[];
  value: number;
  onChange: (i: number) => void;
  idPrefix: string;
}

/** Вкладки с клавиатурной навигацией (стрелки, Home, End). Панель — элемент с id `${idPrefix}Panel`. */
export function Tabs({ label, tabs, value, onChange, idPrefix }: TabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent) => {
    let next = value;
    if (e.key === 'ArrowRight') next = (value + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (value - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(next);
    refs.current[next]?.focus();
  };
  return (
    <HorizontalScroll role="tablist" aria-label={label} onKeyDown={onKey}>
      {tabs.map((t, i) => (
        <button
          key={t}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={`${idPrefix}Tab${i}`}
          aria-selected={value === i}
          aria-controls={`${idPrefix}Panel`}
          tabIndex={value === i ? 0 : -1}
          className={`chip${value === i ? ' on' : ''}`}
          onClick={() => onChange(i)}
        >
          {t}
        </button>
      ))}
    </HorizontalScroll>
  );
}

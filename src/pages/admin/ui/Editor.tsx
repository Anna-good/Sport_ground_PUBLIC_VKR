import { type ReactNode } from 'react';
import { Inline } from '@/shared/ui';
import { texts } from '../texts';

export function Editor({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  return (
    <section className="card col g8">
      <Inline className="between wrap g8">
        <h2 className="h3">{title}</h2>
        <button type="button" className="btn ghost sm" onClick={close}>{texts.zakrytRedaktor}</button>
      </Inline>
      {children}
    </section>
  );
}

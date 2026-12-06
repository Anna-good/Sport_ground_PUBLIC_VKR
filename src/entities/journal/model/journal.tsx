import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { initialJournal, type JournalEntry } from './journalData';
import { texts } from '../texts';

interface JournalValue {
  journal: JournalEntry[];
  addEntry: (entry: { name: string; venueName: string; minutes: number; rpe: number }) => void;
}

const JournalContext = createContext<JournalValue | null>(null);

export function JournalProvider({ children }: { children: ReactNode }) {
  const [journal, setJournal] = useState<JournalEntry[]>(initialJournal);
  const addEntry = useCallback<JournalValue['addEntry']>((e) => {
    setJournal((j) => [{ id: `j${Date.now()}`, name: e.name, meta: texts.min(e.venueName, e.minutes), rpe: e.rpe }, ...j]);
  }, []);
  const value = useMemo(() => ({ journal, addEntry }), [journal, addEntry]);
  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

export function useJournal(): JournalValue {
  const ctx = useContext(JournalContext);
  if (!ctx) throw new Error(texts.usejournalDolzhenIspolzovatsyaVnutriJournalprovider);
  return ctx;
}

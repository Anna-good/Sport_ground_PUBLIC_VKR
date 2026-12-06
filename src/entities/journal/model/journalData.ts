import { texts } from '../texts';

export interface JournalEntry {
  id: string;
  name: string;
  meta: string;
  rpe: number;
}

export const initialJournal: JournalEntry[] = [
  { id: 'j1', name: texts.verkhTela, meta: texts.dvorovayaVorkautPloschadka32Min, rpe: 7 },
  { id: 'j2', name: texts.vsyoTelo, meta: texts.dvorovayaVorkautPloschadka28Min, rpe: 6 },
  { id: 'j3', name: texts.nogi, meta: texts.sportivnayaZonaParkaSokolniki35Min, rpe: 8 },
  { id: 'j4', name: texts.verkhTela, meta: texts.dvorovayaVorkautPloschadka30Min, rpe: 6 },
];

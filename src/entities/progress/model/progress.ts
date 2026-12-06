import { texts } from '../texts';

export type Period = 'week' | 'month' | 'all';

export interface ProgressData {
  kpi: { workouts: string; regularity: string; rpe: string; level: string };
  weeks: { values: number[]; labels: string[]; title: string };
  pullups: { values: number[]; labels: string[] };
}

export const periodLabels: Record<Period, string> = { week: texts.nedelya, month: texts.mesyats, all: texts.vsyoVremya };

export const progressByPeriod: Record<Period, ProgressData> = {
  week: {
    kpi: { workouts: '3', regularity: '100%', rpe: '6,3', level: '2/5' },
    weeks: { title: texts.trenirovokPoDnyam, values: [1, 0, 1, 0, 1, 0, 0], labels: [texts.pn, texts.vt, texts.sr, texts.cht, texts.pt, texts.sb, texts.vs] },
    pullups: { values: [6, 7, 8], labels: [texts.pn, texts.sr, texts.pt] },
  },
  month: {
    kpi: { workouts: '7', regularity: '86%', rpe: '6,5', level: '2/5' },
    weeks: { title: texts.trenirovokPoNedelyam, values: [2, 3, 3, 2, 4], labels: ['1', '2', '3', '4', '5'] },
    pullups: { values: [4, 5, 5, 6, 8], labels: ['1', '2', '3', '4', '5'] },
  },
  all: {
    kpi: { workouts: '19', regularity: '78%', rpe: '6,8', level: '2/5' },
    weeks: { title: texts.trenirovokPoMesyatsam, values: [4, 6, 5, 7, 8, 7], labels: [texts.maya, texts.iyun, texts.iyul, texts.avg, texts.sen, texts.okt] },
    pullups: { values: [2, 3, 4, 5, 6, 8], labels: [texts.maya, texts.iyun, texts.iyul, texts.avg, texts.sen, texts.okt] },
  },
};

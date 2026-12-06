import { texts } from '../texts';

export interface Report {
  id: string;
  venue: string;
  kind: 'Сломано' | 'Новое' | 'Демонтировано';
  tone: 'acc' | 'pri' | 'warn';
  text: string;
}

export const initialReports: Report[] = [
  { id: 'r1', venue: texts.dvorovayaVorkautPloschadka, kind: texts.slomano, tone: 'acc', text: texts.levayaPerekladinaTurnikaShataetsyaPodtverdili3 },
  { id: 'r2', venue: texts.parkUReki, kind: texts.novoe, tone: 'pri', text: texts.poyavilasSkamyaDlyaPressaUVkhoda },
  { id: 'r3', venue: texts.zonaFunktsionalnogoTreninga, kind: texts.demontirovano, tone: 'warn', text: texts.podvesnyePetliSnyaliNaVremyaRemonta },
];

import { texts } from '../texts';

/** Демонстрационные площадки и примерное оснащение. */

export type EquipmentKind = 'bar' | 'parallel' | 'machine' | 'monkey' | 'bench' | 'wall' | 'functional' | 'route';

export interface Equipment {
  name: string;
  count: number;
  kind: EquipmentKind;
}

export interface Venue {
  id: string;
  name: string;
  addr: string;
  dist: string;
  distM: number;
  equipment: Equipment[];
  verified: boolean;
  source: string;
  /** количество типов оборудования для метки на карте */
  types: number;
  pinLabel: string;
  /** позиция метки на макете карты, % */
  pos: { left: number; top: number };
  sourceUrl?: string;
}

const demoVenues: Omit<Venue, 'types'>[] = [
  {
    id: 'dvor',
    name: texts.dvorovayaVorkautPloschadka,
    addr: texts.moskvaRayonSokolnikiUchebnyyPrimer,
    dist: texts.label250M,
    distM: 250,
    equipment: [
      { name: texts.turnik, count: 2, kind: 'bar' },
      { name: texts.perekladina, count: 1, kind: 'bar' },
      { name: texts.brusya, count: 1, kind: 'parallel' },
      { name: texts.skamyaDlyaPressa, count: 1, kind: 'bench' },
      { name: texts.rukokhod, count: 1, kind: 'monkey' },
      { name: texts.shvedskayaStenka, count: 1, kind: 'wall' },
    ],
    verified: false,
    source: texts.uchebnyyNaborDannykh,
    pinLabel: texts.dvor,
    pos: { left: 30, top: 39 },
  },
  {
    id: 'park',
    name: texts.sportivnayaZonaParkaSokolniki,
    addr: texts.moskvaOrientirMitkovskiyProezd11,
    dist: texts.label700M,
    distM: 700,
    equipment: [
      { name: texts.peshekhodnyyMarshrut, count: 1, kind: 'route' },
      { name: texts.begovoyMarshrut, count: 1, kind: 'route' },
      { name: texts.turnik, count: 2, kind: 'bar' },
      { name: texts.brusya, count: 1, kind: 'parallel' },
    ],
    verified: false,
    source: texts.gorodskoyIstochnikPodtverzhdaetNalichieSportivnoyZony,
    sourceUrl: 'https://parksokolniki.mos.ru/r/_content/da502b9239d26f03abdbda1ef25bd20c/prikaz87od.pdf',
    pinLabel: texts.park,
    pos: { left: 71, top: 71 },
  },
  {
    id: 'bulvar',
    name: texts.ulichnyyTrenazhyornyyKompleks,
    addr: texts.moskvaRayonSokolnikiUchebnyyPrimer,
    dist: texts.label11Km,
    distM: 1100,
    equipment: [
      { name: texts.zhimOtGrudi, count: 1, kind: 'machine' },
      { name: texts.tyagaSverkhu, count: 1, kind: 'machine' },
      { name: texts.zhimNogami, count: 1, kind: 'machine' },
      { name: texts.ellipticheskiyTrenazhyor, count: 1, kind: 'machine' },
      { name: texts.stepTrenazhyor, count: 1, kind: 'machine' },
      { name: texts.mayatnik, count: 1, kind: 'machine' },
    ],
    verified: false,
    source: texts.uchebnyyNaborDannykh,
    pinLabel: texts.trenazhyory,
    pos: { left: 24, top: 84 },
  },
  {
    id: 'shkola',
    name: texts.zonaFunktsionalnogoTreninga,
    addr: texts.moskvaRayonSokolnikiUchebnyyPrimer,
    dist: texts.label18Km,
    distM: 1800,
    equipment: [
      { name: texts.podvesnyePetli, count: 2, kind: 'functional' },
      { name: texts.kanat, count: 1, kind: 'functional' },
      { name: texts.shvedskayaStenka, count: 1, kind: 'wall' },
    ],
    verified: false,
    source: texts.uchebnyyNaborDannykh,
    pinLabel: texts.funktsZona,
    pos: { left: 73, top: 39 },
  },
];

export const venues: Venue[] = demoVenues.map((venue) => ({
  ...venue,
  types: venue.equipment.length,
}));

export const equipmentFilters: { key: EquipmentKind | 'all'; label: string }[] = [
  { key: 'all', label: texts.vsyo },
  { key: 'bar', label: texts.turnik },
  { key: 'parallel', label: texts.brusya },
  { key: 'machine', label: texts.trenazhyory },
  { key: 'monkey', label: texts.rukokhod },
  { key: 'bench', label: texts.skamya },
  { key: 'wall', label: texts.shvedskayaStenka },
  { key: 'functional', label: texts.funktsionalnoeOborudovanie },
  { key: 'route', label: texts.marshruty },
];

export const findVenue = (id?: string) => venues.find((v) => v.id === id);

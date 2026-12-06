import { texts } from '../texts';

export const goals = [
  { name: texts.snizhenieVesa, text: texts.umerennayaNagruzkaIKardio, icon: 'bolt', tone: 'acc' },
  { name: texts.silaIMyshechnayaMassa, text: texts.bolshePodkhodovISlozhnyeVarianty, icon: 'dumbbell', tone: '' },
  { name: texts.podderzhanieFormy, text: texts.raznoobrazieIRegulyarnost, icon: 'calendar', tone: 'info' },
  { name: texts.ozdorovlenie, text: texts.myagkayaNagruzkaIRavnovesie, icon: 'shield', tone: 'sun' },
] as const;

export const restrictions = [
  texts.pryzhki,
  texts.visy,
  texts.osevayaNagruzkaNaPozvonochnik,
  texts.glubokiePrisedaniya,
  texts.uprazhneniyaNaPolu,
];

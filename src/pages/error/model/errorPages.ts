import { texts } from '../texts';

export const errorPages = {
  '500': { code: '500', icon: 'alert', title: texts.chtoToPoshloNeTak, text: texts.serverNeOtvetilDannyeTrenirovkiSokhraneny },
  '404': { code: '404', icon: 'search', title: texts.stranitsaNeNaydena, text: texts.vozmozhnoSsylkaUstarelaIliPloschadkaByla },
  '403': { code: '403', icon: 'lock', title: texts.netDostupa, text: texts.etotRazdelDostupenTolkoKontentAdministratoram },
} as const;

export type ErrorCode = keyof typeof errorPages;

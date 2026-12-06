import { texts } from '../texts';

export const legalDocs: { title: string; tab: string; sections: { h: string; p: string }[]; note?: string }[] = [
  {
    tab: texts.soglashenie,
    title: texts.polzovatelskoeSoglashenie,
    sections: [
      { h: texts.label1ObschiePolozheniya, p: texts.servisPloschadkaPetrovaAnnaPetrovnaA },
      { h: texts.label2ChemServisNeYavlyaetsya, p: texts.servisNeOkazyvaetMeditsinskikhUslugNe },
      { h: texts.label3UchyotnayaZapis, p: texts.vyOtvechaeteZaSokhrannostParolyaI },
      { h: texts.label4PravilaIspolzovaniya, p: texts.soobscheniyaObIzmeneniyakhNaPloschadkakhDolzhny },
      { h: texts.label5OtvetstvennostIIzmeneniyaUsloviy, p: texts.vyVypolnyaeteUprazhneniyaNaSvoyRisk },
    ],
  },
  {
    tab: texts.soglasieNaDannye,
    title: texts.soglasieNaObrabotkuPersonalnykhDannykh,
    sections: [
      { h: texts.kakieDannyeObrabatyvayutsya, p: texts.adresElektronnoyPochtyGodRozhdeniyaTsel },
      { h: texts.dlyaChego, p: texts.chtobySozdatAkkauntSostavitIKorrektirovat },
      { h: texts.gdeKhranyatsyaDannye, p: texts.vBazakhDannykhNaTerritoriiRossiyskoy },
      { h: texts.kakOtozvatSoglasie, p: texts.vLyuboyMomentVProfileOtozvat },
    ],
    note: texts.soglasieOformlyaetsyaOtdelnoOtPolzovatelskogoSoglasheniya,
  },
  {
    tab: texts.politika,
    title: texts.politikaObrabotkiDannykh,
    sections: [
      { h: texts.operator, p: texts.petrovaAnnaPetrovnaAPPetrovna },
      { h: texts.osnovanieITseli, p: texts.obrabotkaVedyotsyaVSootvetstviiSFederalnym },
      { h: texts.vashiPrava, p: texts.vyVpravePoluchitSvedeniyaObObrabotke },
      { h: texts.zaschita, p: texts.peredachaPoHttpsParoliKhranyatsyaV },
      { h: texts.dannyeNaUstroystve, p: texts.dlyaRabotyBezSetiPrilozhenieKhranit },
    ],
  },
];

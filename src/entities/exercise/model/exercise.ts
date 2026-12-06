import { texts } from '../texts';

/** Локальный каталог упражнений для открытых площадок. */

export type ExerciseCategory = 'Жим' | 'Тяга' | 'Ноги' | 'Кор' | 'Равновесие' | 'Кардио' | 'Без оборудования';

export interface Alternative {
  name: string;
  level: 'проще' | 'равно' | 'сложнее';
}

export interface Exercise {
  id: string;
  name: string;
  muscles: string;
  muscleTags: string[];
  equipment: string;
  equipment_codes?: string[];
  categories: ExerciseCategory[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  steps: string[];
  easier: string;
  harder: string;
  /** Единица измерения подхода */
  unit: 'повт.' | 'с';
  alternatives: Alternative[];
}

export const exerciseCategories: ('Все' | ExerciseCategory)[] = [
  texts.vse,
  texts.zhim,
  texts.tyaga,
  texts.nogi,
  texts.kor,
  texts.ravnovesie,
  texts.kardio,
  texts.bezOborudovaniya,
];

export const exercises: Exercise[] = [
  {
    id: 'dips',
    name: texts.otzhimaniyaNaBrusyakh,
    muscles: texts.grudTritseps,
    muscleTags: [texts.grud, texts.tritseps],
    equipment: texts.brusya,
    categories: [texts.zhim],
    difficulty: 3,
    steps: [
      texts.obopritesNaBrusyaPryamymiRukamiPlechi,
      texts.medlennoSogniteRukiDoUglaOkolo,
      texts.ottolknitesIVypryamiteRukiNeRaskachivayas,
    ],
    easier: texts.otzhimaniyaOtSkami,
    harder: texts.otzhimaniyaSDopolnitelnymVesom,
    unit: texts.povt,
    alternatives: [
      { name: texts.otzhimaniyaOtSkami, level: texts.prosche },
      { name: texts.klassicheskieOtzhimaniya, level: texts.ravno },
      { name: texts.otzhimaniyaSNogamiNaVozvyshenii, level: texts.slozhnee },
    ],
  },
  {
    id: 'australian',
    name: texts.avstraliyskiePodtyagivaniya,
    muscles: texts.spinaBitseps,
    muscleTags: [texts.spina, texts.bitseps],
    equipment: texts.perekladina,
    categories: [texts.tyaga],
    difficulty: 2,
    steps: [
      texts.vozmitesZaNizkuyuPerekladinuKhvatomChut,
      texts.podtyaniteGrudKPerekladineSvodyaLopatki,
      texts.medlennoOpustitesNeProvisayaVPoyasnitse,
    ],
    easier: texts.sSognutymiNogami,
    harder: texts.podtyagivaniyaNaVysokoyPerekladine,
    unit: texts.povt,
    alternatives: [
      { name: texts.sSognutymiNogami, level: texts.prosche },
      { name: texts.avstraliyskiePodtyagivaniyaUzkimKhvatom, level: texts.ravno },
      { name: texts.podtyagivaniyaSNogamiNaVozvyshenii, level: texts.slozhnee },
    ],
  },
  {
    id: 'pullups',
    name: texts.podtyagivaniya,
    muscles: texts.spinaBitseps,
    muscleTags: [texts.spina, texts.bitseps],
    equipment: texts.turnik,
    categories: [texts.tyaga],
    difficulty: 4,
    steps: [
      texts.povisniteNaTurnikeKhvatomChutShire,
      texts.podtyanitesDoUrovnyaPodborodkaNadPerekladinoy,
      texts.kontroliruemoOpustitesVPolnyyVis,
    ],
    easier: texts.avstraliyskiePodtyagivaniya,
    harder: texts.podtyagivaniyaSPauzoyNaverkhu,
    unit: texts.povt,
    alternatives: [
      { name: texts.avstraliyskiePodtyagivaniya, level: texts.prosche },
      { name: texts.podtyagivaniyaObratnymKhvatom, level: texts.ravno },
      { name: texts.podtyagivaniyaSPauzoyNaverkhu, level: texts.slozhnee },
    ],
  },
  {
    id: 'squats',
    name: texts.prisedaniya,
    muscles: texts.nogiYagoditsy,
    muscleTags: [texts.kvadritsepsy, texts.yagoditsy],
    equipment: texts.bezSnaryada,
    categories: [texts.nogi, texts.bezOborudovaniya],
    difficulty: 1,
    steps: [
      texts.vstanteNogiNaShirinePlechNoski,
      texts.otvediteTazNazadIOpustitesKoleni,
      texts.podnimitesUpirayasVPolVseyStopoy,
    ],
    easier: texts.prisedaniyaSOporoy,
    harder: texts.prisedaniyaSPauzoyVnizu,
    unit: texts.povt,
    alternatives: [
      { name: texts.prisedaniyaSOporoy, level: texts.prosche },
      { name: texts.prisedaniyaSPauzoy, level: texts.ravno },
      { name: texts.prisedaniyaNaOdnoyNogeSOporoy, level: texts.slozhnee },
    ],
  },
  {
    id: 'lunges',
    name: texts.vypady,
    muscles: texts.nogiYagoditsy,
    muscleTags: [texts.kvadritsepsy, texts.yagoditsy],
    equipment: texts.bezSnaryada,
    categories: [texts.nogi, texts.bezOborudovaniya],
    difficulty: 2,
    steps: [
      texts.sdelayteShagVperyodKorpusDerzhitePryamo,
      texts.opustitesTakChtobyObaKolenaSognulis,
      texts.ottolknitesPeredneyNogoyIVernitesV,
    ],
    easier: texts.vypadySOporoyNaRuku,
    harder: texts.bolgarskieVypady,
    unit: texts.povt,
    alternatives: [
      { name: texts.neglubokieVypady, level: texts.prosche },
      { name: texts.vypadyNazad, level: texts.ravno },
      { name: texts.bolgarskieVypady, level: texts.slozhnee },
    ],
  },
  {
    id: 'legraise',
    name: texts.podyomKoleneyVVise,
    muscles: texts.press,
    muscleTags: [texts.press, texts.sgibateliBedra],
    equipment: texts.turnik,
    categories: [texts.kor],
    difficulty: 3,
    steps: [
      texts.povisniteNaTurnikeLopatkiSlegkaOpuscheny,
      texts.podnimiteSognutyeNogiKGrudiNe,
      texts.medlennoOpustiteNogiVIskhodnoePolozhenie,
    ],
    easier: texts.podyomKoleneyVNepolnoyAmplitude,
    harder: texts.podyomPryamykhNogKPerekladine,
    unit: texts.povt,
    alternatives: [
      { name: texts.podyomKoleneyVNepolnoyAmplitude, level: texts.prosche },
      { name: texts.podyomNogNaSkameDlyaPressa, level: texts.ravno },
      { name: texts.podyomPryamykhNog, level: texts.slozhnee },
    ],
  },
  {
    id: 'plank',
    name: texts.planka,
    muscles: texts.kor,
    muscleTags: [texts.kor, texts.plechi],
    equipment: texts.bezSnaryada,
    categories: [texts.kor, texts.bezOborudovaniya],
    difficulty: 1,
    steps: [
      texts.obopritesNaPredplechyaINoskiTelo,
      texts.napryagitePressIYagoditsyNeProgibaytes,
      texts.dyshiteRovnoIUderzhivaytePolozhenieZadannoe,
    ],
    easier: texts.plankaSKolen,
    harder: texts.plankaSPodyomomNogi,
    unit: texts.s,
    alternatives: [
      { name: texts.plankaSKolen, level: texts.prosche },
      { name: texts.bokovayaPlanka, level: texts.ravno },
      { name: texts.plankaSPodyomomNogi, level: texts.slozhnee },
    ],
  },
  {
    id: 'balance',
    name: texts.ravnovesieNaOdnoyNoge,
    muscles: texts.balans,
    muscleTags: [texts.balans, texts.stopa],
    equipment: texts.bezSnaryada,
    categories: [texts.ravnovesie, texts.bezOborudovaniya],
    difficulty: 1,
    steps: [
      texts.vstantePryamoVzglyadNapravteNaNepodvizhnuyu,
      texts.perenesiteVesNaOdnuNoguI,
      texts.uderzhivaytePolozhenieZatemSmeniteNogu,
    ],
    easier: texts.sLyogkoyOporoyNaStenu,
    harder: texts.ravnovesieSZakrytymiGlazami,
    unit: texts.s,
    alternatives: [
      { name: texts.sLyogkoyOporoyNaStenu, level: texts.prosche },
      { name: texts.ravnovesieSPodyomomNaNosok, level: texts.ravno },
      { name: texts.ravnovesieSZakrytymiGlazami, level: texts.slozhnee },
    ],
  },
  {
    id: 'bench-crunch',
    name: texts.skruchivaniyaNaSkame,
    muscles: texts.press,
    muscleTags: [texts.press],
    equipment: texts.skamyaDlyaPressa,
    categories: [texts.kor],
    difficulty: 2,
    steps: [
      texts.lyagteNaSkamyuIZafiksiruyteStopy,
      texts.plavnoPripodnimiteLopatkiSlegkaSblizhayaRyobra,
      texts.opustiteLopatkiObratnoSokhranyayaKontrol,
    ],
    easier: texts.skruchivaniyaNaRovnoyPoverkhnosti,
    harder: texts.skruchivaniyaSPauzoy,
    unit: texts.povt,
    alternatives: [
      { name: texts.skruchivaniyaNaRovnoyPoverkhnosti, level: texts.prosche },
      { name: texts.skruchivaniyaSPauzoy, level: texts.slozhnee },
    ],
  },
  {
    id: 'monkey-hang',
    name: texts.visNaRukokhode,
    muscles: texts.predplechyaPlechevoyPoyas,
    muscleTags: [texts.predplechya, texts.plechevoyPoyas],
    equipment: texts.rukokhod,
    categories: [texts.tyaga],
    difficulty: 2,
    steps: [
      texts.vozmitesDvumyaRukamiZaOdnuPerekladinu,
      texts.perenesiteVesNaRukiUderzhivayaKorpus,
      texts.verniteStopyNaOporuPrezhdeChem,
    ],
    easier: texts.visSChastichnoyOporoyNaStopy,
    harder: texts.perekhodNaSosednyuyuPerekladinu,
    unit: texts.s,
    alternatives: [
      { name: texts.visSChastichnoyOporoyNaStopy, level: texts.prosche },
      { name: texts.perekhodNaSosednyuyuPerekladinu, level: texts.slozhnee },
    ],
  },
  {
    id: 'wall-squat',
    name: texts.prisedaniyaUShvedskoyStenki,
    muscles: texts.kvadritsepsyYagoditsy,
    muscleTags: [texts.kvadritsepsy, texts.yagoditsy2],
    equipment: texts.shvedskayaStenka,
    categories: [texts.nogi],
    difficulty: 1,
    steps: [
      texts.vstanteLitsomKStenkeILegko,
      texts.sogniteNogiIOtvediteTazNazad,
      texts.vstanteZaSchyotUsiliyaNog,
    ],
    easier: texts.prisedaniyaVMensheyAmplitude,
    harder: texts.prisedaniyaBezOpory,
    unit: texts.povt,
    alternatives: [
      { name: texts.prisedaniyaVMensheyAmplitude, level: texts.prosche },
      { name: texts.prisedaniyaBezOpory, level: texts.slozhnee },
    ],
  },
  {
    id: 'chest-press',
    name: texts.zhimOtGrudi,
    muscles: texts.grudTritseps,
    muscleTags: [texts.grud, texts.tritseps2],
    equipment: texts.zhimOtGrudi,
    categories: [texts.zhim],
    difficulty: 2,
    steps: [
      texts.syadteSOporoyNaSpinkuStopy,
      texts.vozmitesZaRukoyatiIPlavnoVyzhmite,
      texts.medlennoVerniteRukoyatiSokhranyayaPolozhenieKorpusa,
    ],
    easier: texts.zhimSMensheyNagruzkoyEsliOna,
    harder: texts.zhimSPauzoyPosleVypryamleniyaRuk,
    unit: texts.povt,
    alternatives: [
      { name: texts.zhimSMensheyNagruzkoyEsliOna, level: texts.prosche },
      { name: texts.zhimSPauzoyPosleVypryamleniyaRuk, level: texts.slozhnee },
    ],
  },
  {
    id: 'lat-pulldown',
    name: texts.tyagaSverkhu,
    muscles: texts.spinaBitseps,
    muscleTags: [texts.spina, texts.bitseps2],
    equipment: texts.tyagaSverkhu,
    categories: [texts.tyaga],
    difficulty: 2,
    steps: [
      texts.syadteUstoychivoIVozmitesZaRukoyati,
      texts.potyaniteRukoyatiVnizNapravlyayaLoktiK,
      texts.plavnoVypryamiteRukiUderzhivayaKorpusNepodvizhno,
    ],
    easier: texts.tyagaSMensheyNagruzkoyEsliOna,
    harder: texts.tyagaSPauzoyVNizhneyTochke,
    unit: texts.povt,
    alternatives: [
      { name: texts.tyagaSMensheyNagruzkoyEsliOna, level: texts.prosche },
      { name: texts.tyagaSPauzoyVNizhneyTochke, level: texts.slozhnee },
    ],
  },
  {
    id: 'leg-press',
    name: texts.zhimNogami,
    muscles: texts.kvadritsepsyYagoditsy,
    muscleTags: [texts.kvadritsepsy, texts.yagoditsy2],
    equipment: texts.zhimNogami,
    categories: [texts.nogi],
    difficulty: 2,
    steps: [
      texts.obopritesSpinoyIPostavteStopyTselikom,
      texts.plavnoVypryamiteNogiSokhranyayaNebolshoySgib,
      texts.vernitesVIskhodnoePolozhenieBezOtryva,
    ],
    easier: texts.zhimVMensheyAmplitude,
    harder: texts.zhimSMedlennymVozvratom,
    unit: texts.povt,
    alternatives: [
      { name: texts.zhimVMensheyAmplitude, level: texts.prosche },
      { name: texts.zhimSMedlennymVozvratom, level: texts.slozhnee },
    ],
  },
  {
    id: 'elliptical',
    name: texts.khodbaNaEllipticheskomTrenazhyore,
    muscles: texts.nogiPlechevoyPoyas,
    muscleTags: [texts.nogi, texts.plechevoyPoyas],
    equipment: texts.ellipticheskiyTrenazhyor,
    categories: [texts.kardio],
    difficulty: 1,
    steps: [
      texts.vozmitesZaRukoyatiIVstanteNa,
      texts.nachnitePlavnoDvigatNogamiSokhranyayteVertikalnoe,
      texts.snizteTempIDozhditesOstanovkiPedaley,
    ],
    easier: texts.khodbaVSpokoynomTempe,
    harder: texts.khodbaSKorotkimUskoreniem,
    unit: texts.s,
    alternatives: [
      { name: texts.khodbaVSpokoynomTempe, level: texts.prosche },
      { name: texts.khodbaSKorotkimUskoreniem, level: texts.slozhnee },
    ],
  },
  {
    id: 'stepper',
    name: texts.shagiNaStepTrenazhyore,
    muscles: texts.kvadritsepsyYagoditsy,
    muscleTags: [texts.kvadritsepsy, texts.yagoditsy2],
    equipment: texts.stepTrenazhyor,
    categories: [texts.kardio],
    difficulty: 1,
    steps: [
      texts.vozmitesZaPoruchniIPostavteStopy,
      texts.poocheryodnoNazhimayteNaPedaliUderzhivayaKorpus,
      texts.plavnoOstanoviteDvizheniePeredSkhodom,
    ],
    easier: texts.shagiSMensheyAmplitudoy,
    harder: texts.shagiVBoleeBystromTempe,
    unit: texts.s,
    alternatives: [
      { name: texts.shagiSMensheyAmplitudoy, level: texts.prosche },
      { name: texts.shagiVBoleeBystromTempe, level: texts.slozhnee },
    ],
  },
  {
    id: 'pendulum',
    name: texts.bokovyeKachaniyaNaMayatnike,
    muscles: texts.kosyeMyshtsyZhivotaYagoditsy,
    muscleTags: [texts.kosyeMyshtsyZhivota, texts.yagoditsy2],
    equipment: texts.mayatnik,
    categories: [texts.kor],
    difficulty: 2,
    steps: [
      texts.vozmitesZaPoruchenIVstanteNa,
      texts.plavnoOtklonitePlatformuVStoronuSokhranyaya,
      texts.vernitesKTsentruIPovtoriteV,
    ],
    easier: texts.bokovyeKachaniyaSMensheyAmplitudoy,
    harder: texts.bokovyeKachaniyaSMedlennymVozvratom,
    unit: texts.povt,
    alternatives: [
      { name: texts.bokovyeKachaniyaSMensheyAmplitudoy, level: texts.prosche },
      { name: texts.bokovyeKachaniyaSMedlennymVozvratom, level: texts.slozhnee },
    ],
  },
  {
    id: 'strap-row',
    name: texts.tyagaVPodvesnykhPetlyakh,
    muscles: texts.spinaBitseps,
    muscleTags: [texts.spina, texts.bitseps2],
    equipment: texts.podvesnyePetli,
    categories: [texts.tyaga],
    difficulty: 2,
    steps: [
      texts.vozmitesZaRukoyatiIOtklonitesNazad,
      texts.podtyaniteGrudKRukoyatyamSokhranyayaPryamuyu,
      texts.vernitesVIskhodnoePolozheniePlavno,
    ],
    easier: texts.tyagaSBoleeVertikalnymKorpusom,
    harder: texts.tyagaSBolshimNaklonomKorpusa,
    unit: texts.povt,
    alternatives: [
      { name: texts.tyagaSBoleeVertikalnymKorpusom, level: texts.prosche },
      { name: texts.tyagaSBolshimNaklonomKorpusa, level: texts.slozhnee },
    ],
  },
  {
    id: 'rope-pull',
    name: texts.tyagaKanataStoya,
    muscles: texts.spinaBitseps,
    muscleTags: [texts.spina, texts.bitseps2],
    equipment: texts.kanat,
    categories: [texts.tyaga],
    difficulty: 3,
    steps: [
      texts.vozmitesDvumyaRukamiZaZakreplyonnyyKanat,
      texts.slegkaOtklonitesNazadUderzhivayaKorpusRovno,
      texts.podtyaniteSebyaKKanatuIPlavno,
    ],
    easier: texts.tyagaSMenshimNaklonom,
    harder: texts.tyagaSPauzoyUKanata,
    unit: texts.povt,
    alternatives: [
      { name: texts.tyagaSMenshimNaklonom, level: texts.prosche },
      { name: texts.tyagaSPauzoyUKanata, level: texts.slozhnee },
    ],
  },
  {
    id: 'pushups',
    name: texts.otzhimaniyaOtPola,
    muscles: texts.grudTritseps,
    muscleTags: [texts.grud, texts.tritseps2],
    equipment: texts.bezSnaryada,
    categories: [texts.zhim, texts.bezOborudovaniya],
    difficulty: 2,
    steps: [
      texts.postavteLadoniChutShirePlechI,
      texts.sogniteLoktiIPlavnoOpustiteGrud,
      texts.ottolknitesLadonyamiSokhranyayaPryamuyuLiniyuKorpusa,
    ],
    easier: texts.otzhimaniyaSKolen,
    harder: texts.otzhimaniyaSPauzoyVnizu,
    unit: texts.povt,
    alternatives: [
      { name: texts.otzhimaniyaSKolen, level: texts.prosche },
      { name: texts.otzhimaniyaSPauzoyVnizu, level: texts.slozhnee },
    ],
  },
  {
    id: 'brisk-walk',
    name: texts.bystrayaKhodba,
    muscles: texts.nogiYagoditsy,
    muscleTags: [texts.nogi, texts.yagoditsy2],
    equipment: texts.peshekhodnyyMarshrut,
    categories: [texts.kardio],
    difficulty: 1,
    steps: [
      texts.nachniteSNeskolkikhMinutSpokoynoyKhodby,
      texts.uskortesDoTempaVKotoromMozhete,
      texts.vKontsePostepennoZamedlites,
    ],
    easier: texts.khodbaVSpokoynomTempe,
    harder: texts.boleeDlitelnyyOtrezokBystroyKhodby,
    unit: texts.s,
    alternatives: [
      { name: texts.khodbaVSpokoynomTempe, level: texts.prosche },
      { name: texts.boleeDlitelnyyOtrezokBystroyKhodby, level: texts.slozhnee },
    ],
  },
  {
    id: 'easy-run',
    name: texts.lyogkiyBeg,
    muscles: texts.nogiYagoditsy,
    muscleTags: [texts.nogi, texts.yagoditsy2],
    equipment: texts.begovoyMarshrut,
    categories: [texts.kardio],
    difficulty: 2,
    steps: [
      texts.nachniteSKhodbyPoRovnomuUchastku,
      texts.pereyditeNaLyogkiyBegKorotkimiEstestvennymi,
      texts.snizteTempIZakonchiteOtrezokKhodboy,
    ],
    easier: texts.cheredovanieKhodbyILyogkogoBega,
    harder: texts.boleeDlitelnyyOtrezokLyogkogoBega,
    unit: texts.s,
    alternatives: [
      { name: texts.cheredovanieKhodbyILyogkogoBega, level: texts.prosche },
      { name: texts.boleeDlitelnyyOtrezokLyogkogoBega, level: texts.slozhnee },
    ],
  },
];

export const findExercise = (id?: string) => exercises.find((e) => e.id === id);

export function matchesExercise(exercise: Exercise, query: string) {
  const normalize = (value: string) => value.trim().toLowerCase().replace(/ё/g, texts.e);
  return normalize(`${exercise.name} ${exercise.muscles} ${exercise.equipment}`).includes(normalize(query));
}

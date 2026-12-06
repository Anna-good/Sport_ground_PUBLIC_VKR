export const texts = {
  // journalData
  verkhTela: "Верх тела",
  dvorovayaVorkautPloschadka32Min: "Дворовая воркаут-площадка · 32 мин",
  vsyoTelo: "Всё тело",
  dvorovayaVorkautPloschadka28Min: "Дворовая воркаут-площадка · 28 мин",
  nogi: "Ноги",
  sportivnayaZonaParkaSokolniki35Min: "Спортивная зона парка «Сокольники» · 35 мин",
  dvorovayaVorkautPloschadka30Min: "Дворовая воркаут-площадка · 30 мин",

  // journal
  min: (venueName: unknown, minutes: unknown) => `${venueName} · ${minutes} мин`,
  usejournalDolzhenIspolzovatsyaVnutriJournalprovider: "useJournal должен использоваться внутри JournalProvider",
} as const;

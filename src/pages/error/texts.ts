export const texts = {
  // errorPages
  chtoToPoshloNeTak: "Что-то пошло не так",
  serverNeOtvetilDannyeTrenirovkiSokhraneny: "Сервер не ответил. Данные тренировки сохранены на устройстве и отправятся автоматически.",
  stranitsaNeNaydena: "Страница не найдена",
  vozmozhnoSsylkaUstarelaIliPloschadkaByla: "Возможно, ссылка устарела или площадка была удалена из каталога.",
  netDostupa: "Нет доступа",
  etotRazdelDostupenTolkoKontentAdministratoram: "Этот раздел доступен только контент-администраторам.",

  // ErrorPage
  oshibka: (code: unknown) => `Ошибка ${code}`,
  oshibka2: "Ошибка",
  tipOshibki: "Тип ошибки",
  naGlavnuyu: "На главную",
  povtorit: "Повторить",
} as const;

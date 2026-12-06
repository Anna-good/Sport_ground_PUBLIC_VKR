import { routes } from '@/shared/config';
import type { IconName } from '@/shared/ui';
import { texts } from '../texts';

export type NavGroup = 'home' | 'venues' | 'exercises' | 'workout' | 'progress' | 'profile';

export const navigationItems: { group: NavGroup; to: string; label: string; icon: IconName }[] = [
  { group: 'home', to: routes.home, label: texts.glavnaya, icon: 'home' },
  { group: 'venues', to: routes.venues, label: texts.ploschadki, icon: 'pin' },
  { group: 'exercises', to: routes.exercises, label: texts.uprazhneniya, icon: 'dumbbell' },
  { group: 'workout', to: routes.workout, label: texts.trenirovka, icon: 'bolt' },
  { group: 'progress', to: routes.progress, label: texts.progress, icon: 'chart' },
  { group: 'profile', to: routes.profile, label: texts.profil, icon: 'user' },
];

/** В нижней панели на телефоне нет «Упражнений»: каталог доступен с главной и из поиска. */
export const tabItems = navigationItems.filter((n) => n.group !== 'exercises');

export const groupBySegment: Record<string, NavGroup> = {
  home: 'home',
  banners: 'home',
  venues: 'venues',
  exercises: 'exercises',
  workout: 'workout',
  rate: 'workout',
  progress: 'progress',
  profile: 'profile',
  admin: 'profile',
};

export const titles: Record<string, string> = {
  home: texts.glavnaya,
  venues: texts.ploschadki,
  exercises: texts.uprazhneniya,
  workout: texts.trenirovka,
  rate: texts.otsenka,
  progress: texts.progress,
  profile: texts.profil,
  admin: texts.adminPanel,
  banners: texts.uvedomleniya,
};

export const segmentOf = (pathname: string) => pathname.split('/')[1] ?? '';

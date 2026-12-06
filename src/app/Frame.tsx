import type { MouseEvent } from 'react';
import { useTheme } from '@/features/themeSwitch';
import { Sprite } from '@/shared/ui';
import { AppRouter } from './router';
import { WorkoutSyncStatus } from './WorkoutSyncStatus';
import { AppRoot } from './AppRoot';
import { texts } from './texts';

export function Frame() {
  const { theme } = useTheme();
  const skip = (e: MouseEvent) => {
    e.preventDefault();
    document.getElementById('main')?.focus();
  };
  return (
    <AppRoot data-theme={theme}>
      <Sprite />
      <a className="skip" href="#main" onClick={skip}>{texts.skipToContent}</a>
      <WorkoutSyncStatus />
      <AppRouter />
      <div id="modalRoot" />
    </AppRoot>
  );
}

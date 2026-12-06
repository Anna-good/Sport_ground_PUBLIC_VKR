import { SegmentedControl, Icon } from '@/shared/ui';
import { useTheme } from '../model/ThemeProvider';
import { texts } from '../texts';

/** Сегментный переключатель «Светлая / Тёмная» для страницы профиля. */
export function ThemeSegment() {
  const { theme, setTheme } = useTheme();
  return (
    <SegmentedControl role="group" aria-label={texts.tema}>
      <button type="button" className={theme === 'light' ? 'on' : ''} aria-pressed={theme === 'light'} onClick={() => setTheme('light')}>
        <Icon name="sun" size="s" />{texts.svetlaya}</button>
      <button type="button" className={theme === 'dark' ? 'on' : ''} aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}>
        <Icon name="moon" size="s" />{texts.tyomnaya}</button>
    </SegmentedControl>
  );
}

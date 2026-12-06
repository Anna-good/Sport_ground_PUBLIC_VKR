import { Icon } from '@/shared/ui';
import { themeLabel, useTheme } from '../model/ThemeProvider';

/** Иконка-кнопка переключения темы. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button type="button" className="btn ghost icon sm" onClick={toggle} aria-label={themeLabel(theme)}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
}

export { ThemeNavButton } from './ThemeNavButton';
export { ThemeSegment } from './ThemeSegment';

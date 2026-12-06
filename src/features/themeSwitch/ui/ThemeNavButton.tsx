import { Icon } from '@/shared/ui';
import { themeLabel, useTheme } from '../model/ThemeProvider';

/** Кнопка с подписью — для бокового меню. */
export function ThemeNavButton({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <button type="button" className={className} onClick={toggle} aria-label={themeLabel(theme)}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      {themeLabel(theme)}
    </button>
  );
}

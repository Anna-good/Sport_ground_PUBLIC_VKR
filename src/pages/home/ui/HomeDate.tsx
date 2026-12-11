import { localCalendarDate, useNow } from '@/shared/lib';

export function HomeDate() {
  const today = new Date(useNow(true, 1_000));
  const formattedDate = today.toLocaleDateString('ru-RU', { dateStyle: 'full' });

  return <time className="muted small" dateTime={localCalendarDate(today)}>{formattedDate}</time>;
}

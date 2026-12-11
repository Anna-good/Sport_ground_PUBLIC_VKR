import type { WorkoutHistoryEntry } from '@/entities/workout';

export function calendarWeeks(history: WorkoutHistoryEntry[], today: Date, count: number) {
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);

  const weeks = Array.from({ length: count }, (_, index) => {
    const start = new Date(monday);
    start.setDate(monday.getDate() - (count - 1 - index) * 7);
    return { start, count: 0, totalRpe: 0, latestCompletedAt: null as number | null };
  });
  const startOfPeriod = weeks[0].start.getTime();
  const endOfPeriod = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).getTime();
  const entries = history.filter((entry) => {
    const completedAt = Date.parse(entry.completed_at);
    if (!(completedAt >= startOfPeriod && completedAt < endOfPeriod)) return false;

    const week = weeks.find(({ start }, index) => {
      const next = weeks[index + 1];
      return start.getTime() <= completedAt && (!next || completedAt < next.start.getTime());
    });
    if (week) {
      week.count++;
      week.totalRpe += entry.rpe;
      week.latestCompletedAt = Math.max(week.latestCompletedAt ?? completedAt, completedAt);
    }
    return true;
  });

  return {
    entries,
    weeks: weeks.map(({ start, count, totalRpe, latestCompletedAt }) => ({
      start,
      count,
      latestCompletedAt,
      averageRpe: count ? totalRpe / count : 0,
    })),
  };
}

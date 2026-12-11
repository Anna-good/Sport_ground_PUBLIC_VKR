import { Link } from 'react-router-dom';
import type { WorkoutHistoryEntry } from '@/entities/workout';
import { routes } from '@/shared/config';
import { Card, Icon } from '@/shared/ui';
import { texts } from '../texts';

export function WorkoutJournal({ entries }: { entries: WorkoutHistoryEntry[] }) {
  return (
    <Card className="col g8">
      <h2 className="h3">{texts.zhurnalTrenirovok}</h2>
      {!entries.length && <p className="small muted">{texts.zaEtotPeriodZavershyonnykhTrenirovokNet}</p>}
      {entries.map((entry) => (
        <Link key={entry.session_id} className="rowItem" to={routes.workoutSession(entry.session_id)}>
          <span className="ico"><Icon name="dumbbell" size="s" /></span>
          <span className="grow">
            <b>{entry.title}</b><br />
            <span className="small muted">{entry.venue_name}{texts.separator}{entry.minutes}{texts.min}{new Date(entry.completed_at).toLocaleDateString('ru-RU')}</span>
          </span>
          {entry.onDevice && <span className="small muted">{texts.onDevice}</span>}
          <span className="tag">{texts.rpe}{entry.rpe}</span>
        </Link>
      ))}
    </Card>
  );
}

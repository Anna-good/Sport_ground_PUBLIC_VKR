import { Stack } from '@/shared/ui';
import { Link } from 'react-router-dom';
import type { Programme } from '@/entities/workout';
import { routes } from '@/shared/config';
import { texts } from '../texts';

export function WeekPlan({ programme }: { programme: Programme }) {
  return (
    <Stack className="g8">
      {[1, 2, 3, 4].map((week) => (
        <section className="card col g8" key={week}>
          <h2 className="h3">{texts.nedelya}{week}{texts.iz4}{week === 4 && texts.oblegchyonnaya}</h2>
          {programme.sessions.filter((session) => session.week === week).map((session) => (
            <Link className="rowItem" key={session.id} to={routes.workoutSession(session.id)}>
              <span className="grow"><b>{session.title}</b><br />
                <span className="small muted">{new Date(session.scheduled_on + 'T12:00:00').toLocaleDateString('ru-RU')}{texts.separator}{session.venue_name}</span>
              </span>
              <span className="tag">
                {session.completed_at ? texts.vypolneno : session.workout_id ? texts.nachato : Math.ceil(session.estimated_seconds / 60) + texts.min}
              </span>
            </Link>
          ))}
        </section>
      ))}
    </Stack>
  );
}

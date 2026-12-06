import { Link } from 'react-router-dom';
import { exerciseTarget, type PlannedSession } from '@/entities/workout';
import { routes } from '@/shared/config';
import { texts } from '../texts';

export function TodayPlan({ session }: { session: PlannedSession }) {
  return (
    <section className="card col g8">
      <h2 className="h3">{texts.uprazhneniyaBlizhayshegoZanyatiya}</h2>
      {session.items.map((item) => (
        <Link key={item.position} className="rowItem" to={routes.exercise(item.exercise_id)}>
          <b className="grow">{item.name}</b><span className="tag">{item.sets}{texts.multiplySign}{exerciseTarget(item)}</span>
        </Link>
      ))}
      {session.warnings.length > 0 && (
        <ul className="small muted">{session.warnings.map((warning, i) => <li key={i}>{warning}</li>)}</ul>
      )}
    </section>
  );
}

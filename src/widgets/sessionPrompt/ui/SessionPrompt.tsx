import { Link } from 'react-router-dom';
import { routes } from '@/shared/config';
import { Card } from '@/shared/ui';
import { texts } from '../texts';

export function SessionPrompt({ message }: { message: string }) {
  return (
    <Card className="col g8">
      <p>{message}</p>
      <Link className="btn primary" to={routes.login}>{texts.login}</Link>
    </Card>
  );
}

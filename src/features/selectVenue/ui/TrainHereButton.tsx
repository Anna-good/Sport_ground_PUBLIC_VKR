import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  changeProgrammeVenue, createProgramme, getCurrentProgramme, ProgrammeRequestError,
} from '@/entities/workout';
import { routes } from '@/shared/config';
import { Stack, Icon } from '@/shared/ui';
import { texts } from '../texts';

export function TrainHereButton({ venueId, verified }: { venueId: number; verified: boolean }) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function choose() {
    setPending(true);
    setError('');
    try {
      const current = await getCurrentProgramme();
      if (current && current.sessions.some((session) => !session.completed_at && session.items.length > 0)) {
        if (current.venue_id !== venueId) {
          const result = await changeProgrammeVenue(current.id, venueId);
          navigate(routes.home, { state: { venueChanges: result.changes } });
          return;
        }
      } else {
        await createProgramme(venueId);
      }
      navigate(routes.home);
    } catch (cause) {
      if (cause instanceof ProgrammeRequestError && cause.status === 401) {
        navigate(routes.login);
      } else {
        setError(cause instanceof Error ? cause.message : texts.neUdalosSostavitProgrammu);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Stack className="g8">
      <button type="button" className="btn primary lg" disabled={pending || !verified}
        onClick={() => void choose()}>
        <Icon name="bolt" />
        {pending ? texts.sostavlyaemProgrammu : texts.trenirovatsyaZdes}
      </button>
      {!verified && <p className="small muted">{texts.dlyaProgrammyNuzhnaPloschadkaSPodtverzhdyonnym}</p>}
      {error && <p role="alert">{error}</p>}
    </Stack>
  );
}

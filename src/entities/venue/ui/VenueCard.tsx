import { Inline } from '@/shared/ui';
import { Link } from 'react-router-dom';
import { routes } from '@/shared/config';
import type { Venue } from '../model/venue';
import { EquipmentTags } from './EquipmentTags';
import { texts } from '../texts';

interface VenueCardProps {
  venue: Venue;
  /** вызывается при наведении/фокусе — нужен, чтобы подсвечивать метку на карте */
  onActive?: (id: string | null) => void;
}

export function VenueCard({ venue, onActive }: VenueCardProps) {
  return (
    <Link
      to={routes.venue(venue.id)}
      className="card lift col"
      style={{ gap: 10, padding: 16 }}
      onMouseEnter={() => onActive?.(venue.id)}
      onMouseLeave={() => onActive?.(null)}
      onFocus={() => onActive?.(venue.id)}
      onBlur={() => onActive?.(null)}
    >
      <Inline className="between">
        <b>{venue.name}</b>
        <span className={`tag ${venue.verified ? 'pri' : 'warn'}`}>{venue.verified ? texts.proverena : texts.neProverena}</span>
      </Inline>
      <p className="small muted">
        {venue.addr}{texts.separator}{venue.dist}
      </p>
      <EquipmentTags equipment={venue.equipment} limit={4} />
    </Link>
  );
}

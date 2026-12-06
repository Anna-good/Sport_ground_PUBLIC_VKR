import { Link } from 'react-router-dom';
import { routes } from '@/shared/config';
import type { Venue } from '@/entities/venue';
import styles from './venueMap.module.scss';
import { MapBox } from './MapBox';
import { texts } from '../texts';

interface Props {
  venues: Venue[];
  currentId?: string;
  onActive: (id: string | null) => void;
  className?: string;
}

/** Схематичная карта площадок. В продакшене заменяется на Leaflet + OpenStreetMap. */
export function VenueMap({ venues, currentId, onActive, className = '' }: Props) {
  return (
    <MapBox className={className} role="region" aria-label={texts.kartaPloschadok}>
      <i className={styles.pk} style={{ left: '6%', top: '8%', width: '30%', height: '30%' }} />
      <i className={styles.pk} style={{ left: '58%', top: '60%', width: '34%', height: '30%' }} />
      <i className={styles.wt} style={{ left: '70%', top: '6%', width: '26%', height: '18%' }} />
      <i className={styles.rd} style={{ left: 0, right: 0, top: '46%', height: 16 }} />
      <i className={styles.rd} style={{ left: 0, right: 0, top: '78%', height: 10 }} />
      <i className={styles.rd} style={{ top: 0, bottom: 0, left: '44%', width: 16 }} />
      <i className={styles.rd} style={{ top: 0, bottom: 0, left: '78%', width: 10 }} />
      <i className={styles.me} style={{ left: '46%', top: '56%' }} />
      {venues.map((p) => (
        <Link
          key={p.id}
          to={routes.venue(p.id)}
          className={`${styles.pin}${p.id === currentId ? ` ${styles.cur}` : ''}`}
          style={{ left: `${p.pos.left}%`, top: `${p.pos.top}%` }}
          aria-label={`${p.name}, ${p.dist}`}
          onMouseEnter={() => onActive(p.id)}
          onMouseLeave={() => onActive(null)}
          onFocus={() => onActive(p.id)}
          onBlur={() => onActive(null)}
        >
          <span className={styles.n}>{p.types}</span>
          {p.pinLabel}
        </Link>
      ))}
      <span className={styles.attr}>{texts.uchebnayaSkhema}</span>
    </MapBox>
  );
}

export { VenueMiniMap } from './VenueMiniMap';

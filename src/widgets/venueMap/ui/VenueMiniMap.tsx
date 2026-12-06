import styles from './venueMap.module.scss';
import { MapBox } from './MapBox';
import { texts } from '../texts';

/** Мини-карта одной площадки на её странице. */
export function VenueMiniMap({ typesCount }: { typesCount: number }) {
  return (
    <MapBox style={{ minHeight: 220, height: 220 }} role="img" aria-label={texts.raspolozheniePloschadkiNaKarte}>
      <i className={styles.pk} style={{ left: '10%', top: '10%', width: '40%', height: '60%' }} />
      <i className={styles.rd} style={{ left: 0, right: 0, top: '62%', height: 14 }} />
      <i className={styles.rd} style={{ top: 0, bottom: 0, left: '56%', width: 12 }} />
      <span className={`${styles.pin} ${styles.cur}`} style={{ left: '30%', top: '50%' }}>
        <span className={styles.n}>{typesCount}</span>{texts.zdes}</span>
      <span className={styles.attr}>{texts.uchebnayaSkhema}</span>
    </MapBox>
  );
}

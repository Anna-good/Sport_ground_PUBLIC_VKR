import styles from './exercise.module.scss';
import { texts } from '../texts';

export function DifficultyDots({ level, label }: { level: number; label?: string }) {
  return (
    <span className={styles.dots} aria-label={label ?? texts.slozhnostIz5(level)} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={i <= level ? styles.f : ''} />
      ))}
    </span>
  );
}

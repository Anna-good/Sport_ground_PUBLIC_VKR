import { LoadingTrack } from './LoadingTrack';
import { PullUpBlob } from './PullUpBlob';
import { Stack } from './Stack';
import styles from './loadingState.module.scss';

export function LoadingState({
  message,
  fill = false,
}: {
  message: string;
  fill?: boolean;
}) {
  return (
    <Stack className={fill ? `${styles.loadingState} ${styles.fill}` : styles.loadingState} role="status">
      <p className="h2">{message}</p>
      <PullUpBlob className={styles.art} decorative />
      <LoadingTrack className={styles.track} aria-hidden="true"><i /></LoadingTrack>
    </Stack>
  );
}

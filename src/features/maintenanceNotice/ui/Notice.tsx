import { Block, withClassName } from '@/shared/ui';
import styles from './maintenanceNotice.module.scss';

export const Notice = withClassName(Block, `banner ${styles.maint}`);

import { Stack, withClassName } from './layout';
import styles from './modal.module.scss';

export const ModalPanel = withClassName(Stack, styles.modal);

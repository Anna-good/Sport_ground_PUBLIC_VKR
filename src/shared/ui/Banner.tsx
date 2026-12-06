import { Fill } from './layout';
import styles from './banner.module.scss';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { BannerSurface } from './BannerSurface';
import { texts } from './texts';

export type BannerTone = 'info' | 'warn' | 'err' | 'ok';

interface BannerProps {
  tone: BannerTone;
  icon: IconName;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  onClose?: () => void;
  role?: 'status' | 'alert';
  className?: string;
}

/** Баннер-сообщение. Для ошибок используйте role="alert", для остального — "status". */
export function Banner({ tone, icon, title, children, action, onClose, role, className }: BannerProps) {
  return (
    <BannerSurface className={className ? `${styles[tone]} ${className}` : styles[tone]} role={role ?? (tone === 'err' ? 'alert' : 'status')}>
      <Icon name={icon} size="s" />
      <Fill>
        {title && <b>{title}</b>}
        <span className="small">{children}</span>
      </Fill>
      {action}
      {onClose && (
        <button type="button" className={styles.x} onClick={onClose} aria-label={texts.zakrytSoobschenie}>
          <Icon name="x" size="s" />
        </button>
      )}
    </BannerSurface>
  );
}

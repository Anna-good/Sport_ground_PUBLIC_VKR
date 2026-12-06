import { useId } from 'react';
import styles from './pullUpBlob.module.scss';
import { texts } from './pullUpBlobTexts';
/** Анимированная клякса на турнике для экрана загрузки. */
export function PullUpBlob({ className, decorative = false }: { className?: string; decorative?: boolean }) {
  const gradientId = useId();
  return (
<svg className={[styles.pull, className].filter(Boolean).join(' ')} viewBox="0 0 240 160" role={decorative ? undefined : "img"} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : texts.tsvetnayaKlyaksaPodtyagivaetsyaNaTurnike}>
<defs><linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF5FA2"/><stop offset=".55" stopColor="#FFA03C"/><stop offset="1" stopColor="#8A63FF"/></linearGradient></defs>
<ellipse className={styles.bshadow} cx="120" cy="150" rx="92" ry="5" fill="var(--ink)" opacity=".1"/>
<g fill="var(--ink)"><rect x="36" y="26" width="8" height="124" rx="4"/><rect x="196" y="26" width="8" height="124" rx="4"/><rect x="38" y="25" width="164" height="9" rx="4.5"/></g>
<g stroke="#FF7A8A" strokeWidth="8" strokeLinecap="round" fill="none"><g transform="translate(90 30)"><path className={styles.arm} d="M0 0 L6 70"/></g><g transform="translate(150 30)"><path className={styles.arm} d="M0 0 L-6 70"/></g></g>
<g className={styles.bjump}>
<g className={styles.legs} stroke="#FF7A8A" strokeWidth="7" strokeLinecap="round" fill="none"><path d="M110 126 L107 142"/><path d="M130 126 L133 142"/></g>
<g transform="translate(120 102)">
<circle r="29" fill={`url(#${gradientId})`}/>
<ellipse cx="-12" cy="-12" rx="9" ry="5.5" fill="#FFD84D" opacity=".75"/><ellipse cx="13" cy="14" rx="9" ry="6" fill="#3DD6A0" opacity=".7"/><circle cx="-15" cy="15" r="5" fill="#5B7CFA" opacity=".8"/>
<circle cx="-40" cy="-8" r="3.5" fill="#FFD84D"/><circle cx="-37" cy="20" r="2.5" fill="#5B7CFA"/><circle cx="39" cy="-14" r="3" fill="#3DD6A0"/><circle cx="41" cy="17" r="2" fill="#FF5FA2"/>
<circle cx="-9" cy="-1" r="7.5" fill="#fff"/><circle cx="9" cy="-1" r="7.5" fill="#fff"/><circle cx="-9" cy="-4" r="3.6" fill="#1C1830"/><circle cx="9" cy="-4" r="3.6" fill="#1C1830"/><circle cx="-8" cy="-5" r="1.1" fill="#fff"/><circle cx="10" cy="-5" r="1.1" fill="#fff"/>
<path d="M-15 -11 L-5 -9 M15 -11 L5 -9" stroke="#1C1830" strokeWidth="2.2" strokeLinecap="round"/>
<path d="M-6 12 Q0 17 6 12" fill="none" stroke="#1C1830" strokeWidth="2.4" strokeLinecap="round"/>
</g>
</g>
<g fill="#FF7A8A"><circle cx="90" cy="30" r="6.5"/><circle cx="150" cy="30" r="6.5"/></g>
</svg>
  );
}

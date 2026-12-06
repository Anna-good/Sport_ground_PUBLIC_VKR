export type IconName =
  | 'home'
  | 'pin'
  | 'dumbbell'
  | 'chart'
  | 'user'
  | 'search'
  | 'filter'
  | 'check'
  | 'x'
  | 'plus'
  | 'minus'
  | 'clock'
  | 'bell'
  | 'wifioff'
  | 'alert'
  | 'wrench'
  | 'lock'
  | 'shield'
  | 'file'
  | 'chev'
  | 'back'
  | 'sun'
  | 'moon'
  | 'eye'
  | 'bolt'
  | 'trash'
  | 'info'
  | 'play'
  | 'swap'
  | 'download'
  | 'calendar'
  | 'list'
  | 'map'
  | 'logout'
  | 'refresh'
  | 'flag';

interface IconProps {
  name: IconName;
  /** s — 18px, l — 28px, xl — 44px, по умолчанию 22px */
  size?: 's' | 'l' | 'xl';
  style?: React.CSSProperties;
}

export function Icon({ name, size, style }: IconProps) {
  return (
    <svg className={size ? `i ${size}` : 'i'} aria-hidden="true" style={style}>
      <use href={`#i${name[0].toUpperCase()}${name.slice(1)}`} />
    </svg>
  );
}

import './logo.module.scss';
import { Icon } from './Icon';
import { LogoContainer } from './LogoContainer';
import { texts } from './texts';

export function Logo({ text = true, textClass }: { text?: boolean; textClass?: string }) {
  return (
    <LogoContainer>
      <b>
        <Icon name="dumbbell" />
      </b>
      {text && <span className={textClass}>{texts.ploschadka}</span>}
    </LogoContainer>
  );
}

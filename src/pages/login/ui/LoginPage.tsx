import { Link } from 'react-router-dom';
import { LoginForm } from '@/features/authByEmail';
import { ThemeToggle } from '@/features/themeSwitch';
import { routes } from '@/shared/config';
import { usePageTitle } from '@/shared/lib';
import { Inline, Screen, Stack, Icon } from '@/shared/ui';
import { texts } from '../texts';

export function LoginPage() {
  usePageTitle(texts.vkhod);
  return (
    <Screen>
      <Stack className="rise" style={{ width: '100%', maxWidth: 460, gap: 16 }}>
        <Inline className="between">
          <Link className="btn ghost sm" to={routes.welcome}>
            <Icon name="back" size="s" />{texts.nazad}</Link>
          <ThemeToggle />
        </Inline>
        <LoginForm />
        <p className="tiny muted center">{texts.vkhodyaVyPrinimaete}{' '}
          <Link to={routes.legal(0)} style={{ textDecoration: 'underline' }}>{texts.usloviyaIspolzovaniya}</Link>{texts.symbol}</p>
      </Stack>
    </Screen>
  );
}

import { Link } from 'react-router-dom';
import { RegisterForm } from '@/features/authByEmail';
import { ThemeToggle } from '@/features/themeSwitch';
import { routes } from '@/shared/config';
import { usePageTitle } from '@/shared/lib';
import { Inline, Screen, Stack, Icon } from '@/shared/ui';
import { texts } from '../texts';

export function RegisterPage() {
  usePageTitle(texts.registratsiya);
  return (
    <Screen>
      <Stack className="rise" style={{ width: '100%', maxWidth: 500, gap: 16 }}>
        <Inline className="between">
          <Link className="btn ghost sm" to={routes.welcome}>
            <Icon name="back" size="s" />{texts.nazad}</Link>
          <ThemeToggle />
        </Inline>
        <RegisterForm />
      </Stack>
    </Screen>
  );
}

import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { IconTile, Metric, Inline, Screen, SegmentedControl, Stack, Icon, type IconName } from '@/shared/ui';
import { routes } from '@/shared/config';
import { usePageTitle } from '@/shared/lib';
import { errorPages, type ErrorCode } from '../model/errorPages';
import { texts } from '../texts';

const errorCodes: ErrorCode[] = ['500', '404', '403'];

export function ErrorPage({ notFound = false }: { notFound?: boolean }) {
  const { code: param } = useParams();
  const navigate = useNavigate();
  const code: ErrorCode = notFound ? '404' : (param as ErrorCode);
  const page = errorPages[code];
  usePageTitle(page ? texts.oshibka(page.code) : texts.oshibka2);
  if (!page) return <Navigate to={routes.error('404')} replace />;

  return (
    <Screen>
      <Stack className="rise" style={{ width: '100%', maxWidth: 520, alignItems: 'center', textAlign: 'center', gap: 18 }}>
        <SegmentedControl role="group" aria-label={texts.tipOshibki}>
          {errorCodes.map((c) => (
            <button key={c} type="button" className={c === code ? 'on' : ''} aria-pressed={c === code} onClick={() => navigate(routes.error(c), { replace: true })}>
              {c}
            </button>
          ))}
        </SegmentedControl>
        <IconTile className="acc xl" key={code}>
          <Icon name={page.icon as IconName} size="xl" />
        </IconTile>
        <Metric className="big" style={{ fontSize: 64, color: 'var(--acc)' }}>
          {page.code}
        </Metric>
        <h1 className="h2">{page.title}</h1>
        <p className="muted" role="alert">
          {page.text}
        </p>
        <Inline className="wrap g8 center">
          <Link className="btn primary lg" to={routes.home}>{texts.naGlavnuyu}</Link>
          <Link className="btn ghost lg" to={routes.loadingHold}>
            <Icon name="refresh" size="s" />{texts.povtorit}</Link>
        </Inline>
      </Stack>
    </Screen>
  );
}

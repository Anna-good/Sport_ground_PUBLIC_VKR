import { Link } from 'react-router-dom';
import { IconTile, Card, Inline, LoadingTrack, Screen, Stack, Icon } from '@/shared/ui';
import { routes } from '@/shared/config';
import { usePageTitle } from '@/shared/lib';
import { texts } from '../texts';

export function MaintenancePage() {
  usePageTitle(texts.tekhnicheskieRaboty);
  return (
    <Screen>
      <Stack className="rise" style={{ width: '100%', maxWidth: 520, alignItems: 'center', textAlign: 'center', gap: 18 }}>
        <IconTile className="sun xl breathe">
          <Icon name="wrench" size="xl" />
        </IconTile>
        <h1 className="h1" style={{ fontSize: 30 }}>{texts.idutTekhnicheskieRaboty}</h1>
        <p className="muted">{texts.myObnovlyaemServisOzhidaemoeVremyaZaversheniya}</p>
        <Card className="col" style={{ gap: 10, width: '100%', textAlign: 'left' }}>
          <LoadingTrack aria-hidden="true">
            <i />
          </LoadingTrack>
          <Inline className="g8 small">
            <Icon name="shield" size="s" />
            <span>{texts.vashiDannyeVBezopasnostiTrenirovkiVypolnennye}</span>
          </Inline>
        </Card>
        <Inline className="wrap g8 center">
          <Link className="btn primary lg" to={routes.loadingHold}>
            <Icon name="refresh" size="s" />{texts.proveritSnova}</Link>
          <Link className="btn ghost lg" to={routes.banners}>{texts.vseBannery}</Link>
        </Inline>
      </Stack>
    </Screen>
  );
}

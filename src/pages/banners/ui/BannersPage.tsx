import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Inline, Page, Stack, Banner, Icon, type BannerTone, type IconName } from '@/shared/ui';
import { routes } from '@/shared/config';
import { usePageTitle } from '@/shared/lib';
import { texts } from '../texts';

interface Item {
  key: string;
  tone: BannerTone;
  icon: IconName;
  title: string;
  text: string;
  action?: { label: string; to?: string };
}

const bannerItems: Item[] = [
  { key: 'off', tone: 'warn', icon: 'wifioff', title: texts.netSeti, text: texts.trenirovkaSokhranyaetsyaNaUstroystveIOtpravitsya },
  { key: 'sync', tone: 'ok', icon: 'check', title: texts.dannyeSinkhronizirovany, text: texts.label3TrenirovkiOtpravlenyNaServer },
  { key: 'srv', tone: 'err', icon: 'alert', title: texts.neUdalosSokhranit, text: texts.dannyeOstalisNaUstroystvePoprobuyteEschyo, action: { label: texts.povtorit } },
  { key: 'ses', tone: 'info', icon: 'lock', title: texts.sessiyaIstekla, text: texts.voyditeSnovaChtobyProdolzhit, action: { label: texts.voyti, to: routes.login } },
  { key: 'val', tone: 'err', icon: 'info', title: texts.proverteFormu, text: texts.parolDolzhenBytNeKoroche8 },
  { key: 'ins', tone: 'info', icon: 'download', title: texts.ustanovitePrilozhenie, text: texts.dobavteEgoNaGlavnyyEkranChtoby, action: { label: texts.ustanovit } },
];

export function BannersPage() {
  usePageTitle(texts.uvedomleniya);
  const [hidden, setHidden] = useState<string[]>([]);

  return (
    <Page className="rise" style={{ maxWidth: 900 }}>
      <div>
        <h1 className="h1" style={{ fontSize: 28 }}>{texts.banneryIUvedomleniya}</h1>
        <p className="muted small mt6">{texts.vseSostoyaniyaSoobscheniyIkhMozhnoZakryt}</p>
      </div>
      <Stack style={{ gap: 12 }} aria-live="polite">
        {bannerItems.filter((b) => !hidden.includes(b.key)).map((b) => (
          <Banner
            key={b.key}
            tone={b.tone}
            icon={b.icon}
            title={b.title}
            onClose={() => setHidden((h) => [...h, b.key])}
            action={
              b.action &&
              (b.action.to ? (
                <Link className="btn ghost sm" style={{ background: 'transparent', borderColor: 'currentColor' }} to={b.action.to}>
                  {b.action.label}
                </Link>
              ) : (
                <button type="button" className="btn ghost sm" style={{ background: 'transparent', borderColor: 'currentColor' }}>
                  {b.action.label}
                </button>
              ))
            }
          >
            {b.text}
          </Banner>
        ))}
        {hidden.length === bannerItems.length && <p className="small muted">{texts.vseSoobscheniyaZakryty}</p>}
      </Stack>
      <Inline className="wrap g8">
        <button type="button" className="btn ghost" onClick={() => setHidden([])}>
          <Icon name="refresh" size="s" />{texts.pokazatSnova}</button>
        <Link className="btn ghost" to={routes.error('500')}>{texts.stranitsyOshibok}</Link>
        <Link className="btn ghost" to={routes.maintenance}>{texts.stranitsaTekhrabot}</Link>
      </Inline>
    </Page>
  );
}

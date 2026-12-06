import { Link, useSearchParams } from 'react-router-dom';
import { Card, Inline, Page, Stack, Banner, Icon, Logo, Tabs } from '@/shared/ui';
import { routes } from '@/shared/config';
import { ThemeToggle } from '@/features/themeSwitch';
import { legalDocs } from '@/entities/legal';
import { useGoBack, usePageTitle } from '@/shared/lib';
import { texts } from '../texts';

export function LegalPage() {
  usePageTitle(texts.dokumenty);
  const [params, setParams] = useSearchParams();
  const goBack = useGoBack(routes.welcome);
  const raw = Number(params.get('doc'));
  const doc = Number.isInteger(raw) && raw >= 0 && raw < legalDocs.length ? raw : 0;
  const current = legalDocs[doc];

  return (
    <Page className="rise" style={{ maxWidth: 1100, margin: '0 auto', gap: 18, width: '100%' }}>
      <Inline className="between">
        <Logo textClass="hideP" />
        <Inline className="g8">
          <ThemeToggle />
          <button type="button" className="btn ghost sm" onClick={goBack}>{texts.zakryt}<Icon name="x" size="s" />
          </button>
        </Inline>
      </Inline>
      <div>
        <h1 className="h1" style={{ fontSize: 30 }}>{texts.dokumenty}</h1>
        <p className="muted small mt6">{texts.chtoVyPrinimaetePriRegistratsiiI}</p>
      </div>
      <Banner tone="warn" icon="info">{texts.chernovikPolyaVKvadratnykhSkobkakhZapolnyaet}</Banner>
      <Tabs
        label={texts.dokumenty}
        idPrefix="legal"
        tabs={legalDocs.map((d) => d.tab)}
        value={doc}
        onChange={(i) => setParams({ doc: String(i) }, { replace: true })}
      />
      <Card className="col legal" style={{ gap: 14 }} role="tabpanel" id="legalPanel" aria-labelledby={`legalTab${doc}`} key={doc}>
        <h2 className="h2">{current.title}</h2>
        {current.sections.map((s) => (
          <Stack key={s.h}  style={{ gap: 6 }}>
            <h3 className="h3">{s.h}</h3>
            <p className="muted">{s.p}</p>
          </Stack>
        ))}
        {current.note && <p className="small muted">{current.note}</p>}
      </Card>
      <Inline className="wrap g16">
        <Link className="btn primary lg grow" to={routes.register}>{texts.prinimayuIVozvraschayusKRegistratsii}</Link>
        <button type="button" className="btn ghost lg" onClick={goBack}>{texts.nazad}</button>
      </Inline>
    </Page>
  );
}

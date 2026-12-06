import { Link, useLocation } from 'react-router-dom';
import { Card, Grid, Inline, Banner, Icon, Logo } from '@/shared/ui';
import { routes } from '@/shared/config';
import { ThemeToggle } from '@/features/themeSwitch';
import { usePageTitle } from '@/shared/lib';
import styles from './welcome.module.scss';
import { WelcomeScreen } from './WelcomeScreen';
import { HeroGrid } from './HeroGrid';
import { HeroCopy } from './HeroCopy';
import { HeroPanel } from './HeroPanel';
import { FloatingCard } from './FloatingCard';
import { PreviewProgress } from './PreviewProgress';
import { texts } from '../texts';

export function WelcomePage() {
  usePageTitle(texts.pageTitle);
  const { state } = useLocation();
  const accountAction = state?.accountAction;
  return (
    <WelcomeScreen>
      {accountAction === 'delete' && (
        <Banner tone="ok" icon="info" role="status">{texts.accountDeleted}</Banner>
      )}

      {accountAction === 'revoke' && (
        <Banner tone="ok" icon="info" role="status">{texts.consentRevoked}</Banner>
      )}
      <Inline className="between">
        <Logo />
        <Inline className="g8">
          <ThemeToggle />
          <Link className="btn ghost sm" to={routes.login}>{texts.login}</Link>
        </Inline>
      </Inline>

      <HeroGrid className="g2 gap40">
        <HeroCopy>
          <span className="eyebrow">{texts.heroEyebrow}</span>
          <h1 className="h1">{texts.heroHeading}</h1>
          <p className={`muted ${styles.description}`}>{texts.heroDescription}</p>
          <Inline className="wrap g16 mt6">
            <Link className="btn primary lg" to={routes.venues}>{texts.browseVenues}<Icon name="chev" />
            </Link>
            <Link className="btn ghost lg" to={routes.register}>{texts.register}</Link>
          </Inline>
          <p className="small muted">{texts.guestCatalog}</p>
        </HeroCopy>

        <HeroPanel aria-hidden="true">
          <FloatingCard>
            <Inline className="g8">
              <span className="ico">
                <Icon name="calendar" />
              </span>
              <div>
                <b>{texts.previewWeek}</b>
                <p className="small muted">{texts.previewWorkout}</p>
              </div>
            </Inline>
            <PreviewProgress className="bar">
              <i />
            </PreviewProgress>
          </FloatingCard>
          <FloatingCard>
            <Inline className="g8">
              <span className="ico acc">
                <Icon name="pin" />
              </span>
              <div>
                <b>{texts.previewVenue}</b>
                <p className="small muted">{texts.previewEquipment}</p>
              </div>
            </Inline>
          </FloatingCard>
          <FloatingCard>
            <Inline className="g8">
              <span className="ico info">
                <Icon name="wifioff" />
              </span>
              <div>
                <b>{texts.previewOffline}</b>
                <p className="small muted">{texts.previewSync}</p>
              </div>
            </Inline>
          </FloatingCard>
        </HeroPanel>
      </HeroGrid>

      <Grid className="g3">
        {[
          { icon: 'pin', tone: '', h: texts.equipmentBenefitTitle, p: texts.equipmentBenefitDescription },
          { icon: 'bolt', tone: 'acc', h: texts.adaptationBenefitTitle, p: texts.adaptationBenefitDescription },
          { icon: 'chart', tone: 'info', h: texts.progressBenefitTitle, p: texts.progressBenefitDescription },
        ].map((f) => (
          <Card key={f.h} className={`row g16 flat ${styles.benefit}`}>
            <span className={`ico ${f.tone}`}>
              <Icon name={f.icon as 'pin'} />
            </span>
            <div>
              <h2 className="h3">{f.h}</h2>
              <p className="small muted">{f.p}</p>
            </div>
          </Card>
        ))}
      </Grid>

      <Inline className="wrap g16 small muted mtAuto">
        <Link to={routes.legal(0)} className={styles.legalLink}>{texts.terms}</Link>
        <Link to={routes.legal(2)} className={styles.legalLink}>{texts.privacyPolicy}</Link>
        <span>{texts.healthNotice}</span>
      </Inline>
    </WelcomeScreen>
  );
}

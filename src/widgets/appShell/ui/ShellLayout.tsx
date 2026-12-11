import { useEffect, useState } from 'react';
import { loadCurrentUser } from '@/features/authByEmail';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { GlobalSearch } from '@/features/globalSearch';
import { MaintenanceBanner } from '@/features/maintenanceNotice';
import { ThemeNavButton, ThemeToggle } from '@/features/themeSwitch';
import { routes } from '@/shared/config';
import { useOnline } from '@/shared/lib';
import { Card, Fill, Inline, LayoutFrame, Banner, Icon, Logo, ScrollMain } from '@/shared/ui';
import { groupBySegment, navigationItems, tabItems, titles, segmentOf } from '../model/nav';
import styles from './appShell.module.scss';
import { texts } from '../texts';

/** Каркас внутренних экранов: боковое меню (десктоп), рейка (планшет), таб-бар (телефон). */
export function ShellLayout() {
  const { pathname } = useLocation();
  const online = useOnline();
  const seg = segmentOf(pathname);
  const group = groupBySegment[seg];
  const [displayName, setDisplayName] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    loadCurrentUser(controller.signal).then((user) => {
      if (!controller.signal.aborted) setDisplayName(user?.display_name ?? null);
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  const initial = displayName ? Array.from(displayName.toLocaleUpperCase('ru-RU'))[0] : null;

  const navLink = (n: (typeof navigationItems)[number]) => (
    <NavLink key={n.to} to={n.to} className={`${styles.navi}${group === n.group ? ` ${styles.on}` : ''}`} aria-current={group === n.group ? 'page' : undefined}>
      <Icon name={n.icon} />
      {n.label}
    </NavLink>
  );

  return (
    <>
      <nav className={styles.side} aria-label={texts.osnovnayaNavigatsiya}>
        <Link to={routes.home} aria-label={texts.ploschadkaNaGlavnuyu} style={{ margin: '4px 8px 22px' }}>
          <Logo />
        </Link>
        {navigationItems.map(navLink)}
        <Fill />
        <Card className="flat soft" style={{ padding: 16 }}>
          <Inline className="g8">
            <Icon name="wifioff" size="s" />
            <b className="small">{texts.rabotaetBezSeti}</b>
          </Inline>
          <p className="tiny muted mt6">{texts.trenirovkiSokhranyayutsyaNaUstroystveIOtpravyatsya}</p>
        </Card>
        <ThemeNavButton className={styles.navi} />
      </nav>

      <nav className={styles.rail} aria-label={texts.osnovnayaNavigatsiya}>
        <Link to={routes.home} aria-label={texts.ploschadkaNaGlavnuyu} className="logo" style={{ justifyContent: 'center', margin: '2px 0 14px' }}>
          <b>
            <Icon name="dumbbell" />
          </b>
        </Link>
        {navigationItems.map(navLink)}
      </nav>

      <LayoutFrame style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <MaintenanceBanner />
        {!online && (
          <Banner tone="warn" icon="wifioff" title={texts.netSeti} className="offline">{texts.sokhranyaemNaUstroystveOtpravimPozzhe}</Banner>
        )}
        <header className={styles.top}>
          <Fill className="h2 nowrapEllipsis">{titles[seg] ?? ''}</Fill>
          <GlobalSearch />
          <ThemeToggle />
          <Link to={routes.banners} className="btn ghost icon sm hideP" aria-label={texts.uvedomleniya}>
            <Icon name="bell" />
          </Link>
          <Link to={routes.profile} className="avatar" aria-label={texts.profil}>
            {initial ?? <Icon name="user" size="s" />}
          </Link>
        </header>
        <ScrollMain>
          <Outlet context={displayName} />
        </ScrollMain>
      </LayoutFrame>

      <nav className={styles.tabbar} aria-label={texts.osnovnayaNavigatsiya}>
        {tabItems.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={`${styles.tab}${n.group === 'workout' ? ` ${styles.mid}` : ''}${group === n.group ? ` ${styles.on}` : ''}`}
            aria-current={group === n.group ? 'page' : undefined}
            aria-label={n.label}
          >
            <Icon name={n.icon} />
            {n.group !== 'workout' && <span>{n.label}</span>}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

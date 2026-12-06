import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loadCurrentUser, logoutAccount, type CurrentUser } from '@/features/authByEmail';
import {
  AccountModals,
  ConsentRow,
  DeleteAccountButton,
  useAccountActions,
} from '@/features/accountActions';
import { ThemeSegment } from '@/features/themeSwitch';
import { routes } from '@/shared/config';
import { usePageTitle, useMinimumLoading } from '@/shared/lib';
import { Avatar, Card, Fill, Inline, Page, Banner, Icon, LoadingState } from '@/shared/ui';
import {
  goals,
  restrictions,
  loadQuestionnaire,
  profileGoals,
  profileRestrictions,
  ProfileSessionExpired,
  type Questionnaire,
} from '@/entities/user';
import { texts } from '../texts';

const roleLabels: Record<CurrentUser['role'], string> = {
  user: texts.polzovatel,
  content_admin: texts.kontentAdministrator,
  customer_representative: texts.predstavitelZakazchika,
};

export function ProfilePage() {
  usePageTitle(texts.profil);
  const actions = useAccountActions();

  const navigate = useNavigate();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

    useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const currentUser = await loadCurrentUser();
        if (!active) return;

        if (currentUser === null) {
          setNeedsLogin(true);
          return;
        }

        const savedQuestionnaire = await loadQuestionnaire();
        if (!active) return;

        setQuestionnaire(savedQuestionnaire);
        setUser(currentUser);
      } catch (err) {
        if (!active) return;

        if (err instanceof ProfileSessionExpired) {
          setNeedsLogin(true);
          return;
        }

        setLoadError(texts.neUdalosZagruzitProfilProverteServer);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLogoutError('');
    setLoggingOut(true);

    try {
      await logoutAccount();
      setUser(null);
      setQuestionnaire(null);
      navigate(routes.welcome, { replace: true });
    } catch {
      setLogoutError(texts.neUdalosVyytiIzAkkauntaPoprobuyte);
    } finally {
      setLoggingOut(false);
    }
  };

  const showLoading = useMinimumLoading(user === null && !loadError && !needsLogin);
  useEffect(() => {
    if (needsLogin && !showLoading) navigate(routes.login, { replace: true });
  }, [navigate, needsLogin, showLoading]);

  if (showLoading) return <Page><LoadingState message={texts.zagruzhaemProfil} /></Page>;
  if (loadError) {
    return (
      <Page>
        <Banner tone="err" icon="info" role="alert">{loadError}</Banner>
      </Page>
    );
  }

  if (user === null) return null;

  return (
    <Page className="rise" style={{ maxWidth: 900 }}>
      <Card className="row g16">
        <Avatar style={{ width: 64, height: 64, borderRadius: 20, fontSize: 22 }}>
          {user.email.slice(0, 2).toUpperCase()}
        </Avatar>
        <Fill>
          <h1 className="h2">{texts.profil}</h1>
          <p className="small muted">{user.email}{texts.separator}{roleLabels[user.role]}</p>
        </Fill>
      </Card>

      <Card className="col" style={{ gap: 14 }}>
        <h2 className="h3">{texts.oformlenie}</h2>
        <ThemeSegment />
      </Card>

            <Card className="col" style={{ gap: 10 }}>
        <h2 className="h3">{texts.moiParametry}</h2>

        {questionnaire ? (
          <>
            <p>{texts.tsel}{goals[profileGoals.indexOf(questionnaire.goal)].name}</p>
            <p>{texts.raspisanie}{questionnaire.sessions_per_week}{texts.vNedelyu}{texts.po}{questionnaire.session_minutes}{texts.min}</p>
            <p>{texts.urovenPodgotovki}{questionnaire.fitness_level}{texts.iz5}</p>
            <p>{texts.isklyucheniya}{
                questionnaire.restriction_codes
                  .map((code) => restrictions[profileRestrictions.indexOf(code)])
                  .join(', ') || texts.net
              }
            </p>
          </>
        ) : (
          <p className="small muted">{texts.anketaEschyoNeZapolnena}</p>
        )}

        <Link
          className="btn ghost"
          to={questionnaire ? `${routes.onboarding(1)}&edit=1` : routes.onboarding(1)}
        >
          {questionnaire ? texts.redaktirovatAnketu : texts.zapolnitAnketu}
        </Link>
      </Card>

      <Card className="col" style={{ gap: 4 }}>
        <h2 className="h3">{texts.dannyeIDokumenty}</h2>
        <Link className="rowItem" to={routes.legal()}>
          <span className="ico">
            <Icon name="file" />
          </span>
          <span className="grow">
            <b>{texts.soglashenieIPolitikaObrabotkiDannykh}</b>
          </span>
          <Icon name="chev" size="s" />
        </Link>
        <ConsentRow actions={actions} />
      </Card>

      <Card className="col" style={{ gap: 4 }}>
        <h2 className="h3">{texts.ustanovkaNaGlavnyyEkran}</h2>
        <p className="small muted" style={{ padding: '6px 0' }}>{texts.chromeIEdgeMenyuBrauzeraUstanovit}</p>
      </Card>

      {user.role !== 'user' && (
        <Card className="col g8">
          <Link className="rowItem" to={routes.admin}>
            <Icon name="lock" size="s" />
            <b className="grow">{user.role === 'content_admin' ? texts.upravlenieKatalogom : texts.obezlichennayaStatistika}</b>
            <Icon name="chev" size="s" />
          </Link>
        </Card>
      )}

            {logoutError && (
        <Banner tone="err" icon="info" role="alert">{logoutError}</Banner>
      )}

      <Inline className="wrap g8">
        <button
          type="button"
          className="btn ghost"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <Icon name="logout" size="s" />
          {loggingOut ? texts.vykhodim : texts.vyyti}
        </button>
        <DeleteAccountButton actions={actions} />
      </Inline>

      <AccountModals
        actions={actions}
        onSuccess={(action) => {
          setUser(null);
          setQuestionnaire(null);
          navigate(routes.welcome, {
            replace: true,
            state: { accountAction: action },
          });
        }}
      />
    </Page>
  );
}

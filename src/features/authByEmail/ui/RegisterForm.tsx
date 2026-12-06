import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { routes } from '@/shared/config';
import { isEmail } from '@/shared/lib';
import { Banner, PasswordField } from '@/shared/ui';
import { loginAccount, registerAccount } from '../api/authApi';
import { texts } from '../texts';

type Errors = Partial<Record<'email' | 'pw' | 'consent' | 'terms' | 'form', string>>;

export function RegisterForm() {
  const navigate = useNavigate();
  const emailId = useId();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [consent, setConsent] = useState(false);
  const [terms, setTerms] = useState(false);
    const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const address = email.trim();
    const next: Errors = {};

    if (!isEmail(address)) next.email = texts.vvediteKorrektnyyAdresElektronnoyPochty;
    if (pw.length < 8 || pw.length > 128) {
      next.pw = texts.parolDolzhenBytDlinoyOt8;
    }
    if (!consent) next.consent = texts.nuzhnoSoglasieNaObrabotkuPersonalnykhDannykh;
    if (!terms) next.terms = texts.nuzhnoPrinyatPolzovatelskoeSoglashenie;

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);

    try {
      await registerAccount({
        email: address,
        password: pw,
        consent_accepted: consent,
        terms_accepted: terms,
      });

      try {
        await loginAccount({ email: address, password: pw });
      } catch {
        setErrors({
          form: texts.akkauntSozdanAvtomaticheskiyVkhodNeUdalsya,
        });
        return;
      }

      navigate(routes.onboarding(1), { replace: true });
    } catch (err) {
      setErrors({
        form: err instanceof TypeError
          ? texts.neUdalosSvyazatsyaSServeromProverte
          : err instanceof Error ? err.message : texts.neUdalosSozdatAkkaunt,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errorList = Object.values(errors);

  return (
    <form className="card col" style={{ gap: 18 }} onSubmit={submit} noValidate>
        <div>
          <h1 className="h2">{texts.sozdatAkkaunt}</h1>
          <p className="muted small mt6">{texts.pochtaIParolAnketuZapolniteNa}</p>
        </div>
        {errorList.length > 0 && (
          <Banner tone="err" icon="info" title={texts.proverteFormu} role="alert">
            {errorList.join(' ')}
          </Banner>
        )}
        <div>
          <label className="label" htmlFor={emailId}>{texts.elektronnayaPochta}</label>
          <input
            id={emailId}
            className="input"
            type="email"
            autoComplete="email"
            placeholder={texts.nameExampleRu}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email || undefined}
          />
        </div>
        <PasswordField
          label={texts.parol}
          value={pw}
          onChange={setPw}
          placeholder={texts.neKoroche8Simvolov}
          autoComplete="new-password"
          hint={texts.naServereKhranitsyaKheshParolya}
          invalid={!!errors.pw}
        />
        <hr className="sep" />
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!errors.consent || undefined} />
          <span>{texts.dayu}<Link to={routes.legal(1)}>{texts.soglasieNaObrabotkuPersonalnykhDannykh}</Link>{texts.onoOformlyaetsyaOtdelnoOtPolzovatelskogoSoglasheniya}</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} aria-invalid={!!errors.terms || undefined} />
          <span>{texts.prinimayu}<Link to={routes.legal(0)}>{texts.polzovatelskoeSoglashenie}</Link>{texts.iOznakomlenS}<Link to={routes.legal(2)}>{texts.politikoyObrabotkiDannykh}</Link>{texts.symbol}</span>
        </label>
        <Banner tone="info" icon="shield">{texts.myNeSobiraemDiagnozyISvedeniya}</Banner>
        <button type="submit" className="btn primary block lg" disabled={submitting}>
          {submitting ? texts.sozdayomAkkaunt : texts.sozdatAkkaunt}
        </button>
        <p className="small center muted">{texts.uzheEstAkkaunt}{' '}
          <Link to={routes.login} className="link" style={{ textDecoration: 'underline' }}>{texts.voyti}</Link>
        </p>
      </form>
  );
}

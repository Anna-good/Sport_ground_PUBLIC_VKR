import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { routes } from '@/shared/config';
import { isEmail } from '@/shared/lib';
import { Banner, PasswordField } from '@/shared/ui';
import { loginAccount } from '../api/authApi';
import { texts } from '../texts';

export function LoginForm() {
  const navigate = useNavigate();
  const emailId = useId();
  const errId = useId();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
    const [error, setError] = useState<{
    field: 'email' | 'pw' | 'form';
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const address = email.trim();
    if (!isEmail(address)) {
      setError({ field: 'email', text: texts.vvediteKorrektnyyAdresElektronnoyPochty });
      return;
    }

    if (pw.length < 8 || pw.length > 128) {
      setError({ field: 'pw', text: texts.vvediteParolDlinoyOt8Do });
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await loginAccount({ email: address, password: pw });
      navigate(routes.home, { replace: true });
    } catch (err) {
      setError({
        field: 'form',
        text: err instanceof TypeError
          ? texts.neUdalosSvyazatsyaSServeromProverte
          : err instanceof Error ? err.message : texts.neUdalosVoyti,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card col" style={{ gap: 18 }} onSubmit={submit} noValidate>
        <div>
          <h1 className="h2">{texts.sVozvrascheniem}</h1>
          <p className="muted small mt6">{texts.voyditeChtobyOtkrytSvoyuProgrammu}</p>
        </div>
        {error && (
          <Banner tone="err" icon="info" role="alert">
            <span id={errId}>{error.text}</span>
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
            aria-invalid={error?.field === 'email' || undefined}
            aria-describedby={error?.field === 'email' ? errId : undefined}
          />
        </div>
        <PasswordField
          label={texts.parol}
          value={pw}
          onChange={setPw}
          placeholder={texts.vvediteParol}
          autoComplete="current-password"
          invalid={error?.field === 'pw'}
          describedBy={error?.field === 'pw' ? errId : undefined}
        />
        <button type="submit" className="btn primary block lg" disabled={submitting}>
          {submitting ? texts.vkhodim : texts.voyti}
        </button>
        <Link className="btn ghost block" to={routes.venues}>{texts.prodolzhitKakGost}</Link>
        <p className="small center muted">{texts.netAkkaunta}{' '}
          <Link to={routes.register} className="link" style={{ textDecoration: 'underline' }}>{texts.zaregistrirovatsya}</Link>
        </p>
      </form>
  );
}

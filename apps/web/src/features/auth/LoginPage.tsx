import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './auth-context';
import { extractErrorMessage } from '../../lib/api-client';
import { IconBadge, IconChevronRight, IconScan, IconUsers } from '../../components/icons';
import { Brandmark } from '../../components/Brandmark';
import { BrandMotif } from '../../components/BrandMotif';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Identifiants invalides'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-brand">
        <BrandMotif className="login-brand-motif" />
        <div className="login-brand-content">
          <Brandmark size={44} className="login-brand-mark" />
          <h1 className="login-brand-title">
            Afric&apos;Éduc
            <br />
            Access
          </h1>
          <p className="login-brand-tagline">
            Une identité numérique unique pour chaque membre : badge, vérification et
            traçabilité, du campus au terrain.
          </p>
          <ul className="login-brand-features">
            <li>
              <IconBadge /> Badge numérique infalsifiable
            </li>
            <li>
              <IconScan /> Contrôle d&apos;accès instantané
            </li>
            <li>
              <IconUsers /> Gestion des rôles et habilitations
            </li>
          </ul>
        </div>
      </section>

      <section className="login-form-panel">
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="eyebrow">Bienvenue</div>
          <h2 className="login-form-title">Connexion</h2>
          <p className="login-form-subtitle">Accédez à votre espace badge et contrôle d&apos;accès.</p>

          <div className="field">
            <label htmlFor="email">Adresse e-mail</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="vous@africeduc.dev"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="password">Mot de passe</label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary login-submit" disabled={isSubmitting}>
            {isSubmitting ? 'Connexion…' : 'Se connecter'}
            {!isSubmitting && <IconChevronRight width={16} height={16} />}
          </button>
        </form>
      </section>
    </div>
  );
}

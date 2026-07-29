import { useEffect, useState } from 'react';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import { IconFingerprint } from '../../components/icons';
import { describeWebauthnError, isPasskeySupported, registerPasskey } from '../auth/webauthn';

interface CredentialSummary {
  id: string;
  createdAt: string;
}

export function PasskeySection() {
  const [credentials, setCredentials] = useState<CredentialSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const supported = isPasskeySupported();

  function loadCredentials() {
    setIsLoading(true);
    apiClient
      .get<CredentialSummary[]>('/webauthn/credentials')
      .then((res) => setCredentials(res.data))
      .catch(() => setCredentials([]))
      .finally(() => setIsLoading(false));
  }

  useEffect(loadCredentials, []);

  async function handleRegister() {
    setMessage(null);
    setIsRegistering(true);
    try {
      await registerPasskey();
      setMessage({ tone: 'success', text: 'Passkey enregistrée avec succès.' });
      loadCredentials();
    } catch (err) {
      setMessage({ tone: 'error', text: describeWebauthnError(err) });
    } finally {
      setIsRegistering(false);
    }
  }

  async function handleRemove(id: string) {
    try {
      await apiClient.delete(`/webauthn/credentials/${id}`);
      loadCredentials();
    } catch (err) {
      setMessage({ tone: 'error', text: extractErrorMessage(err) });
    }
  }

  if (!supported) return null;

  return (
    <section className="passkey-card">
      <div className="passkey-card-header">
        <div className="passkey-card-icon">
          <IconFingerprint width={18} height={18} />
        </div>
        <div>
          <h2 className="form-card-title">Connexion biométrique</h2>
          <p className="passkey-card-desc">
            Ajoutez une passkey (Windows Hello, Touch ID, empreinte du terminal) pour vous connecter sans mot de
            passe. Aucune donnée biométrique n&apos;est envoyée ni stockée par le serveur.
          </p>
        </div>
      </div>

      {!isLoading && credentials.length > 0 && (
        <ul className="passkey-list">
          {credentials.map((cred) => (
            <li key={cred.id} className="passkey-list-item">
              <span>
                Passkey ajoutée le{' '}
                {new Date(cred.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
              <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => handleRemove(cred.id)}>
                Retirer
              </button>
            </li>
          ))}
        </ul>
      )}

      {message && (
        <p className={message.tone === 'error' ? 'form-error' : 'passkey-success'}>{message.text}</p>
      )}

      <button type="button" className="btn btn-ghost" onClick={handleRegister} disabled={isRegistering}>
        <IconFingerprint width={16} height={16} />
        {isRegistering ? 'Enregistrement…' : 'Ajouter une passkey sur cet appareil'}
      </button>
    </section>
  );
}

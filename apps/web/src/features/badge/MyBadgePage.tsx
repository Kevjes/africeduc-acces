import { useEffect, useState } from 'react';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { Badge } from '../../lib/types';

export function MyBadgePage() {
  const [badge, setBadge] = useState<Badge | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<Badge>('/me/badge')
      .then((res) => setBadge(res.data))
      .catch((err) => setError(extractErrorMessage(err, 'Impossible de charger le badge')))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <p>Chargement du badge…</p>;
  if (error) return <p className="error-text">{error}</p>;
  if (!badge) return null;

  return (
    <section className="badge-card">
      <h1>Mon badge numérique</h1>
      <div className={`badge-status badge-status--${badge.status.toLowerCase()}`}>
        {badge.status === 'ACTIVE' ? 'Actif' : 'Désactivé'}
      </div>
      <img src={badge.qrCode} alt="QR code du badge" className="badge-qr" />
      <dl className="badge-meta">
        <dt>Titulaire</dt>
        <dd>{badge.holder.fullName}</dd>
        <dt>Identifiant</dt>
        <dd className="badge-id">{badge.id}</dd>
        <dt>Créé le</dt>
        <dd>{new Date(badge.createdAt).toLocaleString('fr-FR')}</dd>
        {badge.expiresAt && (
          <>
            <dt>Expire le</dt>
            <dd>{new Date(badge.expiresAt).toLocaleString('fr-FR')}</dd>
          </>
        )}
      </dl>
    </section>
  );
}

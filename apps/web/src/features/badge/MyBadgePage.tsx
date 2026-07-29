import { useEffect, useState } from 'react';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { Badge } from '../../lib/types';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/EmptyState';
import { Brandmark } from '../../components/Brandmark';
import { BrandMotif } from '../../components/BrandMotif';
import { PasskeySection } from './PasskeySection';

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

  return (
    <div>
      <PageHeader eyebrow="Espace personnel" title="Mon badge numérique" />

      {isLoading ? (
        <div className="skeleton-badge" aria-hidden="true" />
      ) : error ? (
        <EmptyState tone="danger" title="Badge indisponible" description={error} />
      ) : badge ? (
        <div className="badge-layout">
          <article className={`id-card id-card--${badge.status.toLowerCase()}`}>
            <BrandMotif className="id-card-motif" />
            <div className="id-card-top">
              <span className="id-card-org">
                <Brandmark size={16} /> Afric&apos;Éduc
              </span>
              <span className={`chip ${badge.status === 'ACTIVE' ? 'chip-success' : 'chip-danger'}`}>
                {badge.status === 'ACTIVE' ? 'Actif' : 'Désactivé'}
              </span>
            </div>

            <div className="id-card-body">
              <div className="id-card-photo" aria-hidden="true">
                {badge.holder.fullName
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
              <div className="id-card-identity">
                <div className="id-card-name">{badge.holder.fullName}</div>
                <div className="id-card-email">{badge.holder.email}</div>
              </div>
            </div>

            <div className="id-card-qr-wrap">
              <img src={badge.qrCode} alt="QR code du badge" className="id-card-qr" />
            </div>

            <div className="id-card-footer">
              <span className="mono id-card-id">{badge.id}</span>
            </div>
          </article>

          <dl className="badge-meta-panel">
            <div className="badge-meta-row">
              <dt>Créé le</dt>
              <dd>{new Date(badge.createdAt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</dd>
            </div>
            {badge.expiresAt && (
              <div className="badge-meta-row">
                <dt>Expire le</dt>
                <dd>{new Date(badge.expiresAt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</dd>
              </div>
            )}
            <div className="badge-meta-row">
              <dt>Vérification</dt>
              <dd>Présentez le QR code ou communiquez l&apos;identifiant à un administrateur.</dd>
            </div>
          </dl>
        </div>
      ) : null}

      {!isLoading && badge && <PasskeySection />}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { AccessLogEntry } from '../../lib/types';
import { ResultBadge } from '../../components/ResultBadge';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/EmptyState';

export function MyHistoryPage() {
  const [logs, setLogs] = useState<AccessLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<AccessLogEntry[]>('/access-control/history/me')
      .then((res) => setLogs(res.data))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Espace personnel"
        title="Mon historique"
        description="Chaque vérification de votre badge, qu'elle réussisse ou non, est journalisée ici."
      />

      {isLoading ? (
        <p className="loading-text">Chargement…</p>
      ) : error ? (
        <EmptyState tone="danger" title="Historique indisponible" description={error} />
      ) : logs.length === 0 ? (
        <EmptyState title="Aucun contrôle pour l'instant" description="Votre badge n'a pas encore été vérifié." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Résultat</th>
                <th>Contrôlé par</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="mono">{new Date(log.createdAt).toLocaleString('fr-FR')}</td>
                  <td>
                    <ResultBadge result={log.result} />
                  </td>
                  <td>{log.scannedByUser?.fullName ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

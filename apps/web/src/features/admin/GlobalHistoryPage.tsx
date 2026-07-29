import { useEffect, useState } from 'react';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { AccessLogEntry } from '../../lib/types';
import { ResultBadge } from '../../components/ResultBadge';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/EmptyState';

export function GlobalHistoryPage() {
  const [logs, setLogs] = useState<AccessLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<AccessLogEntry[]>('/access-control/history')
      .then((res) => setLogs(res.data))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Historique global"
        description="Toutes les tentatives de vérification de badge, tous utilisateurs confondus."
      />

      {isLoading ? (
        <p className="loading-text">Chargement…</p>
      ) : error ? (
        <EmptyState tone="danger" title="Historique indisponible" description={error} />
      ) : logs.length === 0 ? (
        <EmptyState title="Aucun contrôle enregistré" description="Les vérifications de badge apparaîtront ici." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Résultat</th>
                <th>Titulaire du badge</th>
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
                  <td>{log.badge?.user.fullName ?? '—'}</td>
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

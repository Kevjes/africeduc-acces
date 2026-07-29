import { useEffect, useState } from 'react';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { AccessLogEntry } from '../../lib/types';
import { ResultBadge } from '../../components/ResultBadge';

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

  if (isLoading) return <p>Chargement de l&apos;historique…</p>;
  if (error) return <p className="error-text">{error}</p>;

  return (
    <section>
      <h1>Historique global des contrôles</h1>
      {logs.length === 0 ? (
        <p>Aucun contrôle enregistré pour le moment.</p>
      ) : (
        <table className="data-table">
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
                <td>{new Date(log.createdAt).toLocaleString('fr-FR')}</td>
                <td>
                  <ResultBadge result={log.result} />
                </td>
                <td>{log.badge?.user.fullName ?? '—'}</td>
                <td>{log.scannedByUser?.fullName ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

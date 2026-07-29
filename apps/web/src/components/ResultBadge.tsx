import type { AccessResult } from '../lib/types';

const LABELS: Record<AccessResult, string> = {
  VALID: 'Valide',
  EXPIRED: 'Expiré',
  DISABLED: 'Désactivé',
  UNKNOWN: 'Inconnu',
  USER_DISABLED: 'Utilisateur désactivé',
};

export function ResultBadge({ result }: { result: AccessResult }) {
  return <span className={`result-badge result-badge--${result.toLowerCase()}`}>{LABELS[result]}</span>;
}

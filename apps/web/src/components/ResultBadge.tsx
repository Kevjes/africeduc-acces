import type { AccessResult } from '../lib/types';

const LABELS: Record<AccessResult, string> = {
  VALID: 'Valide',
  EXPIRED: 'Expiré',
  DISABLED: 'Désactivé',
  UNKNOWN: 'Inconnu',
  USER_DISABLED: 'Utilisateur désactivé',
};

const TONES: Record<AccessResult, 'success' | 'warning' | 'danger'> = {
  VALID: 'success',
  EXPIRED: 'warning',
  DISABLED: 'warning',
  USER_DISABLED: 'warning',
  UNKNOWN: 'danger',
};

export function ResultBadge({ result }: { result: AccessResult }) {
  return <span className={`chip chip-${TONES[result]}`}>{LABELS[result]}</span>;
}

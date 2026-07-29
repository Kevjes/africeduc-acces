import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Le QR encode "<badgeId>.<signature>" plutôt que le seul UUID : la signature HMAC
 * permet de rejeter un QR forgé avant même d'interroger la base, sans jamais exposer
 * le secret côté client (elle est vérifiée uniquement côté serveur).
 */
export function signBadgeId(badgeId: string, secret: string): string {
  const signature = createHmac('sha256', secret).update(badgeId).digest('base64url');
  return `${badgeId}.${signature}`;
}

export function verifySignedBadgeToken(
  token: string,
  secret: string,
): { badgeId: string; isSignatureValid: boolean } | null {
  const separatorIndex = token.lastIndexOf('.');
  if (separatorIndex === -1) {
    return null;
  }

  const badgeId = token.slice(0, separatorIndex);
  const providedSignature = token.slice(separatorIndex + 1);
  const expectedSignature = createHmac('sha256', secret).update(badgeId).digest('base64url');

  const provided = Buffer.from(providedSignature);
  const expected = Buffer.from(expectedSignature);
  const isSignatureValid =
    provided.length === expected.length && timingSafeEqual(provided, expected);

  return { badgeId, isSignatureValid };
}

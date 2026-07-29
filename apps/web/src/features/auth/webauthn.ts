import { startAuthentication, startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { AuthUser } from '../../lib/types';

export function isPasskeySupported(): boolean {
  return browserSupportsWebAuthn();
}

export async function registerPasskey(): Promise<void> {
  const { data: optionsJSON } = await apiClient.get('/webauthn/registration/options');
  const response = await startRegistration({ optionsJSON });
  await apiClient.post('/webauthn/registration/verify', { response });
}

interface PasskeyLoginResult {
  accessToken: string;
  user: AuthUser;
}

/**
 * Connexion par passkey "discoverable" : aucun email requis. Le navigateur
 * présente directement à l'utilisateur les passkeys enregistrées sur cet
 * appareil pour ce site (popup native), et le serveur retrouve le compte via
 * l'identifiant embarqué dans la credential (`userHandle`).
 */
export async function loginWithDiscoverablePasskey(): Promise<PasskeyLoginResult> {
  const { data: optionsJSON } = await apiClient.post('/webauthn/authentication/discoverable-options');
  const response = await startAuthentication({ optionsJSON });
  const { data } = await apiClient.post<PasskeyLoginResult>('/webauthn/authentication/verify', { response });
  return data;
}

export function describeWebauthnError(error: unknown): string {
  if (error instanceof Error && error.name === 'NotAllowedError') {
    return 'Vérification annulée ou expirée.';
  }
  return extractErrorMessage(error, 'La vérification biométrique a échoué');
}

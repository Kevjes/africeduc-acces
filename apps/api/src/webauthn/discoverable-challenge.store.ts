import { Injectable } from '@nestjs/common';

const CHALLENGE_TTL_MS = 60_000;

/**
 * Challenges d'authentification WebAuthn "discoverable" (login sans email
 * préalable) : à cette étape on ne sait pas encore quel utilisateur répond,
 * donc le challenge ne peut pas être rattaché à une ligne `User` comme pour
 * le flow avec email. Un cache en mémoire process suffit ici — le projet
 * tourne en une seule instance API, et un redémarrage entre les deux étapes
 * du login ne fait qu'obliger l'utilisateur à retenter (pas de perte de
 * données ni de faille de sécurité).
 */
@Injectable()
export class DiscoverableChallengeStore {
  private readonly challenges = new Map<string, number>();

  issue(challenge: string): void {
    this.evictExpired();
    this.challenges.set(challenge, Date.now() + CHALLENGE_TTL_MS);
  }

  /** Consomme (usage unique) et retourne si le challenge était valide et non expiré. */
  consume(challenge: string): boolean {
    const expiresAt = this.challenges.get(challenge);
    this.challenges.delete(challenge);
    return expiresAt !== undefined && expiresAt > Date.now();
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [challenge, expiresAt] of this.challenges) {
      if (expiresAt <= now) {
        this.challenges.delete(challenge);
      }
    }
  }
}

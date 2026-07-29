import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
  type WebAuthnCredential,
} from '@simplewebauthn/server';
import type { User, WebauthnCredential } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { DiscoverableChallengeStore } from './discoverable-challenge.store';

type UserWithCredentials = User & { webauthnCreds: WebauthnCredential[] };

@Injectable()
export class WebauthnService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly authService: AuthService,
    private readonly discoverableChallenges: DiscoverableChallengeStore,
  ) {}

  private get rpName() {
    return this.config.getOrThrow<string>('WEBAUTHN_RP_NAME');
  }

  private get rpID() {
    return this.config.getOrThrow<string>('WEBAUTHN_RP_ID');
  }

  private get origin() {
    return this.config.getOrThrow<string>('WEBAUTHN_ORIGIN');
  }

  async generateRegistrationOptionsFor(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { webauthnCreds: true },
    });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    const options = await generateRegistrationOptions({
      rpName: this.rpName,
      rpID: this.rpID,
      // Lie explicitement la credential à notre UUID interne (`userHandle` côté
      // authentificateur) : c'est ce qui permettra de retrouver le compte au
      // login sans email, quand l'utilisateur choisit sa passkey dans la popup
      // native du système plutôt que de la saisir.
      userID: new TextEncoder().encode(user.id),
      userName: user.email,
      userDisplayName: user.fullName,
      attestationType: 'none',
      // Empêche d'enregistrer deux fois le même authentificateur pour ce compte.
      excludeCredentials: user.webauthnCreds.map((cred) => ({
        id: cred.credentialId,
        transports: cred.transports ? (JSON.parse(cred.transports) as AuthenticatorTransport[]) : undefined,
      })),
      authenticatorSelection: {
        // 'required' : condition nécessaire pour que la passkey soit
        // "discoverable" et proposée par le navigateur sans email préalable.
        residentKey: 'required',
        userVerification: 'preferred',
      },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { currentChallenge: options.challenge },
    });

    return options;
  }

  async verifyRegistration(userId: string, response: RegistrationResponseJSON) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.currentChallenge) {
      throw new BadRequestException('Aucune tentative d\'enregistrement en cours pour cet utilisateur');
    }

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: user.currentChallenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpID,
    });

    await this.prisma.user.update({ where: { id: userId }, data: { currentChallenge: null } });

    if (!verification.verified || !verification.registrationInfo) {
      throw new BadRequestException('Échec de la vérification de l\'authentificateur');
    }

    const { credential } = verification.registrationInfo;

    // Ce qui est persisté : uniquement l'identifiant public de la credential, sa
    // clé publique et son compteur anti-rejeu — jamais de donnée biométrique,
    // qui ne quitte jamais l'authentificateur de l'utilisateur (exigence du sujet).
    await this.prisma.webauthnCredential.create({
      data: {
        userId: user.id,
        credentialId: credential.id,
        publicKey: Buffer.from(credential.publicKey),
        counter: BigInt(credential.counter),
        transports: response.response.transports ? JSON.stringify(response.response.transports) : null,
      },
    });

    return { verified: true };
  }

  async generateAuthenticationOptionsFor(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { webauthnCreds: true },
    });

    // Ne révèle jamais si l'email existe : mêmes options génériques si le
    // compte est introuvable ou n'a aucune passkey enregistrée.
    if (!user || user.webauthnCreds.length === 0) {
      return generateAuthenticationOptions({ rpID: this.rpID, userVerification: 'preferred' });
    }

    const options = await generateAuthenticationOptions({
      rpID: this.rpID,
      userVerification: 'preferred',
      allowCredentials: user.webauthnCreds.map((cred) => ({
        id: cred.credentialId,
        transports: cred.transports ? (JSON.parse(cred.transports) as AuthenticatorTransport[]) : undefined,
      })),
    });

    await this.prisma.user.update({ where: { id: user.id }, data: { currentChallenge: options.challenge } });

    return options;
  }

  /**
   * Options d'authentification "discoverable" : aucun `allowCredentials`, donc
   * le navigateur affiche directement à l'utilisateur les passkeys qu'il a
   * enregistrées pour ce site — pur login biométrique, sans email.
   */
  async generateDiscoverableAuthenticationOptions() {
    const options = await generateAuthenticationOptions({ rpID: this.rpID, userVerification: 'preferred' });
    this.discoverableChallenges.issue(options.challenge);
    return options;
  }

  async verifyDiscoverableAuthentication(response: AuthenticationResponseJSON) {
    if (!response.response?.userHandle) {
      throw new UnauthorizedException('Cette passkey n\'est pas liée à un compte identifiable');
    }

    const userId = new TextDecoder().decode(this.base64UrlToBytes(response.response.userHandle));
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { webauthnCreds: true },
    });
    if (!user) {
      throw new UnauthorizedException('Compte introuvable pour cette passkey');
    }

    return this.completeAuthentication(user, response, (challenge) => {
      if (!this.discoverableChallenges.consume(challenge)) {
        throw new UnauthorizedException('Challenge expiré ou déjà utilisé, réessayez');
      }
      return true;
    });
  }

  async verifyAuthentication(email: string, response: AuthenticationResponseJSON) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { webauthnCreds: true },
    });

    if (!user || !user.currentChallenge) {
      throw new UnauthorizedException('Aucune tentative d\'authentification en cours pour ce compte');
    }

    const expectedChallenge = user.currentChallenge;
    return this.completeAuthentication(user, response, async (challenge) => {
      await this.prisma.user.update({ where: { id: user.id }, data: { currentChallenge: null } });
      return challenge === expectedChallenge;
    });
  }

  private async completeAuthentication(
    user: UserWithCredentials,
    response: AuthenticationResponseJSON,
    challengeGuard: (challenge: string) => boolean | Promise<boolean>,
  ) {
    if (!user.isActive) {
      throw new UnauthorizedException('Ce compte a été désactivé');
    }

    const credentialRecord = user.webauthnCreds.find((cred) => cred.credentialId === response.id);
    if (!credentialRecord) {
      throw new UnauthorizedException('Cette clé de sécurité n\'est pas enregistrée sur ce compte');
    }

    const credential: WebAuthnCredential = {
      id: credentialRecord.credentialId,
      publicKey: new Uint8Array(credentialRecord.publicKey),
      counter: Number(credentialRecord.counter),
      transports: credentialRecord.transports
        ? (JSON.parse(credentialRecord.transports) as AuthenticatorTransport[])
        : undefined,
    };

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challengeGuard,
      expectedOrigin: this.origin,
      expectedRPID: this.rpID,
      credential,
    });

    if (!verification.verified) {
      throw new UnauthorizedException('Échec de la vérification biométrique');
    }

    // Met à jour le compteur anti-rejeu pour empêcher le clonage d'authentificateur.
    await this.prisma.webauthnCredential.update({
      where: { id: credentialRecord.id },
      data: { counter: BigInt(verification.authenticationInfo.newCounter) },
    });

    const tokens = await this.authService.issueTokens({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    return {
      tokens,
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
    };
  }

  private base64UrlToBytes(base64url: string): Uint8Array {
    const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(base64url.length + ((4 - (base64url.length % 4)) % 4), '=');
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }

  async listCredentials(userId: string) {
    const creds = await this.prisma.webauthnCredential.findMany({
      where: { userId },
      select: { id: true, createdAt: true, transports: true },
      orderBy: { createdAt: 'desc' },
    });
    return creds;
  }

  async removeCredential(userId: string, credentialRecordId: string) {
    const cred = await this.prisma.webauthnCredential.findUnique({ where: { id: credentialRecordId } });
    if (!cred || cred.userId !== userId) {
      throw new NotFoundException('Clé de sécurité introuvable');
    }
    await this.prisma.webauthnCredential.delete({ where: { id: credentialRecordId } });
    return { removed: true };
  }
}

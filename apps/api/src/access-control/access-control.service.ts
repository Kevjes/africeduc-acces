import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccessResult } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { verifySignedBadgeToken } from '../badges/qr-signer';

export interface VerificationOutcome {
  result: AccessResult;
  message: string;
  badge?: {
    id: string;
    status: string;
    holderName: string;
    createdAt: Date;
    expiresAt: Date | null;
  };
}

const RESULT_MESSAGES: Record<AccessResult, string> = {
  VALID: 'Badge valide',
  EXPIRED: 'Badge expiré',
  DISABLED: 'Badge désactivé',
  UNKNOWN: 'Badge inconnu',
  USER_DISABLED: "Utilisateur désactivé",
};

@Injectable()
export class AccessControlService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async verify(rawInput: string, scannedByUserId: string): Promise<VerificationOutcome> {
    const badgeId = this.extractBadgeId(rawInput);

    // Un badgeId non résolvable (signature invalide sur un QR, format absurde en
    // saisie manuelle) est traité comme "inconnu" — jamais comme une erreur HTTP :
    // l'énoncé exige un résultat métier affichable, pas un crash.
    if (!badgeId) {
      return this.finalize(AccessResult.UNKNOWN, scannedByUserId, rawInput, null);
    }

    const badge = await this.prisma.badge.findUnique({
      where: { id: badgeId },
      include: { user: { select: { fullName: true, isActive: true } } },
    });

    if (!badge) {
      return this.finalize(AccessResult.UNKNOWN, scannedByUserId, rawInput, null);
    }

    if (!badge.user.isActive) {
      return this.finalize(AccessResult.USER_DISABLED, scannedByUserId, rawInput, badge);
    }

    if (badge.status === 'DISABLED') {
      return this.finalize(AccessResult.DISABLED, scannedByUserId, rawInput, badge);
    }

    if (badge.expiresAt && badge.expiresAt.getTime() < Date.now()) {
      return this.finalize(AccessResult.EXPIRED, scannedByUserId, rawInput, badge);
    }

    return this.finalize(AccessResult.VALID, scannedByUserId, rawInput, badge);
  }

  /**
   * Accepte soit un QR signé "<uuid>.<signature>", soit un UUID brut saisi
   * manuellement. Un QR dont la signature ne correspond pas est rejeté ici,
   * avant toute lecture en base — il ne peut donc jamais ressortir "valide".
   */
  private extractBadgeId(rawInput: string): string | null {
    const trimmed = rawInput.trim();
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (UUID_REGEX.test(trimmed)) {
      return trimmed;
    }

    const secret = this.config.getOrThrow<string>('QR_SIGNING_SECRET');
    const parsed = verifySignedBadgeToken(trimmed, secret);
    if (parsed && parsed.isSignatureValid && UUID_REGEX.test(parsed.badgeId)) {
      return parsed.badgeId;
    }

    return null;
  }

  private async finalize(
    result: AccessResult,
    scannedByUserId: string,
    scannedInput: string,
    badge: { id: string; status: string; createdAt: Date; expiresAt: Date | null; user: { fullName: string } } | null,
  ): Promise<VerificationOutcome> {
    await this.prisma.accessLog.create({
      data: {
        badgeId: badge?.id ?? null,
        scannedInput,
        result,
        scannedByUserId,
      },
    });

    return {
      result,
      message: RESULT_MESSAGES[result],
      badge: badge
        ? {
            id: badge.id,
            status: badge.status,
            holderName: badge.user.fullName,
            createdAt: badge.createdAt,
            expiresAt: badge.expiresAt,
          }
        : undefined,
    };
  }

  getGlobalHistory(take = 100) {
    return this.prisma.accessLog.findMany({
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        badge: { include: { user: { select: { fullName: true, email: true } } } },
        scannedByUser: { select: { fullName: true, email: true } },
      },
    });
  }

  getHistoryForUser(userId: string, take = 100) {
    return this.prisma.accessLog.findMany({
      where: { badge: { userId } },
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        scannedByUser: { select: { fullName: true, email: true } },
      },
    });
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';
import { signBadgeId } from './qr-signer';

@Injectable()
export class BadgesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  createForUser(userId: string) {
    return this.prisma.badge.create({ data: { userId } });
  }

  async getForUser(userId: string) {
    const badge = await this.prisma.badge.findUnique({
      where: { userId },
      include: { user: { select: { fullName: true, email: true } } },
    });
    if (!badge) {
      throw new NotFoundException('Aucun badge associé à cet utilisateur');
    }

    const qrDataUrl = await this.buildQrCode(badge.id);

    return {
      id: badge.id,
      status: badge.status,
      createdAt: badge.createdAt,
      expiresAt: badge.expiresAt,
      holder: { fullName: badge.user.fullName, email: badge.user.email },
      qrCode: qrDataUrl,
    };
  }

  private async buildQrCode(badgeId: string): Promise<string> {
    const secret = this.config.getOrThrow<string>('QR_SIGNING_SECRET');
    const signedToken = signBadgeId(badgeId, secret);
    return QRCode.toDataURL(signedToken, { errorCorrectionLevel: 'M', margin: 1, width: 320 });
  }
}

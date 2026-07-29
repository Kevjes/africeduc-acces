import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AccessResult, BadgeStatus } from '@prisma/client';
import { AccessControlService } from './access-control.service';
import { PrismaService } from '../prisma/prisma.service';
import { signBadgeId } from '../badges/qr-signer';

const QR_SECRET = 'test-secret-for-unit-tests-32chars';

describe('AccessControlService', () => {
  let service: AccessControlService;
  let prisma: {
    badge: { findUnique: jest.Mock };
    accessLog: { create: jest.Mock; findMany: jest.Mock };
  };

  const scannerId = 'admin-uuid';
  const now = new Date();
  const future = new Date(now.getTime() + 1000 * 60 * 60 * 24);
  const past = new Date(now.getTime() - 1000 * 60 * 60 * 24);

  beforeEach(async () => {
    prisma = {
      badge: { findUnique: jest.fn() },
      accessLog: { create: jest.fn().mockResolvedValue({}), findMany: jest.fn() },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AccessControlService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: { getOrThrow: () => QR_SECRET },
        },
      ],
    }).compile();

    service = moduleRef.get(AccessControlService);
  });

  const BADGE_UUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

  function mockBadge(overrides: Partial<{ status: BadgeStatus; expiresAt: Date | null; userIsActive: boolean }>) {
    prisma.badge.findUnique.mockResolvedValue({
      id: BADGE_UUID,
      status: overrides.status ?? BadgeStatus.ACTIVE,
      createdAt: now,
      expiresAt: overrides.expiresAt ?? null,
      user: { fullName: 'Jean Test', isActive: overrides.userIsActive ?? true },
    });
  }

  it('retourne UNKNOWN quand le badge est introuvable en base', async () => {
    prisma.badge.findUnique.mockResolvedValue(null);

    const outcome = await service.verify('11111111-1111-1111-1111-111111111111', scannerId);

    expect(outcome.result).toBe(AccessResult.UNKNOWN);
    expect(prisma.accessLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ result: AccessResult.UNKNOWN, badgeId: null }) }),
    );
  });

  it('retourne UNKNOWN quand un QR signé a une signature invalide (falsifié)', async () => {
    const outcome = await service.verify('11111111-1111-1111-1111-111111111111.fake-signature', scannerId);

    expect(outcome.result).toBe(AccessResult.UNKNOWN);
    expect(prisma.badge.findUnique).not.toHaveBeenCalled();
  });

  it('accepte un QR signé valide et retourne VALID pour un badge actif', async () => {
    mockBadge({});
    const signedToken = signBadgeId(BADGE_UUID, QR_SECRET);

    const outcome = await service.verify(signedToken, scannerId);

    expect(outcome.result).toBe(AccessResult.VALID);
    expect(outcome.badge?.id).toBe(BADGE_UUID);
  });

  it('retourne USER_DISABLED quand le titulaire du badge est désactivé', async () => {
    mockBadge({ userIsActive: false });

    const outcome = await service.verify(BADGE_UUID, scannerId);

    expect(outcome.result).toBe(AccessResult.USER_DISABLED);
  });

  it('retourne DISABLED quand le badge lui-même est désactivé', async () => {
    mockBadge({ status: BadgeStatus.DISABLED });

    const outcome = await service.verify(BADGE_UUID, scannerId);

    expect(outcome.result).toBe(AccessResult.DISABLED);
  });

  it('retourne EXPIRED quand la date d\'expiration est dépassée', async () => {
    mockBadge({ expiresAt: past });

    const outcome = await service.verify(BADGE_UUID, scannerId);

    expect(outcome.result).toBe(AccessResult.EXPIRED);
  });

  it('retourne VALID quand la date d\'expiration est dans le futur', async () => {
    mockBadge({ expiresAt: future });

    const outcome = await service.verify(BADGE_UUID, scannerId);

    expect(outcome.result).toBe(AccessResult.VALID);
  });

  it('priorise USER_DISABLED sur DISABLED si les deux conditions sont vraies', async () => {
    mockBadge({ status: BadgeStatus.DISABLED, userIsActive: false });

    const outcome = await service.verify(BADGE_UUID, scannerId);

    expect(outcome.result).toBe(AccessResult.USER_DISABLED);
  });

  it('enregistre systématiquement une entrée AccessLog, y compris en cas d\'échec', async () => {
    prisma.badge.findUnique.mockResolvedValue(null);

    await service.verify('not-a-uuid-at-all', scannerId);

    expect(prisma.accessLog.create).toHaveBeenCalledTimes(1);
  });
});

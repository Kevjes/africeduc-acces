import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import cookieParser from 'cookie-parser';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Afric\'Éduc Access (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;
  let createdUserId: string;
  let userBadgeId: string;

  const adminEmail = `e2e-admin-${Date.now()}@test.dev`;
  const userEmail = `e2e-user-${Date.now()}@test.dev`;
  const password = 'TestPassword123!';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    prisma = app.get(PrismaService);

    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(password, 4),
        fullName: 'E2E Admin',
        role: 'ADMIN',
        badge: { create: {} },
      },
    });
  });

  afterAll(async () => {
    await prisma.accessLog.deleteMany({ where: { badge: { user: { email: { in: [adminEmail, userEmail] } } } } });
    await prisma.badge.deleteMany({ where: { user: { email: { in: [adminEmail, userEmail] } } } });
    await prisma.user.deleteMany({ where: { email: { in: [adminEmail, userEmail] } } });
    await app.close();
  });

  it('connecte l\'admin et retourne un access token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.role).toBe('ADMIN');
    adminToken = res.body.accessToken;
  });

  it('rejette un login avec un mauvais mot de passe', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password: 'wrong-password' })
      .expect(401);
  });

  it('refuse l\'accès aux routes protégées sans token', async () => {
    await request(app.getHttpServer()).get('/api/users').expect(401);
  });

  it('permet à l\'admin de créer un utilisateur USER (avec badge auto-généré)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: userEmail, password, fullName: 'E2E User' })
      .expect(201);

    expect(res.body.role).toBe('USER');
    createdUserId = res.body.id;
  });

  it('connecte le nouvel utilisateur USER', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: userEmail, password })
      .expect(200);

    userToken = res.body.accessToken;
  });

  it('interdit à un USER d\'accéder à la liste des utilisateurs (403)', async () => {
    await request(app.getHttpServer())
      .get('/api/users')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
  });

  it('permet à un USER de consulter son propre badge', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/me/badge')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(res.body.qrCode).toMatch(/^data:image\/png;base64,/);
    userBadgeId = res.body.id;
  });

  it('permet à l\'admin de scanner (par UUID) le badge du USER et d\'obtenir VALID', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/access-control/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ input: userBadgeId })
      .expect(201);

    expect(res.body.result).toBe('VALID');
  });

  it('retourne UNKNOWN pour un badge inexistant', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/access-control/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ input: '00000000-0000-0000-0000-000000000000' })
      .expect(201);

    expect(res.body.result).toBe('UNKNOWN');
  });

  it('désactive l\'utilisateur puis retourne USER_DISABLED au scan de son badge', async () => {
    await request(app.getHttpServer())
      .patch(`/api/users/${createdUserId}/deactivate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const res = await request(app.getHttpServer())
      .post('/api/access-control/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ input: userBadgeId })
      .expect(201);

    expect(res.body.result).toBe('USER_DISABLED');
  });

  it('empêche l\'utilisateur désactivé de se reconnecter', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: userEmail, password })
      .expect(401);
  });

  it('journalise chaque vérification dans l\'historique global consultable par l\'admin', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/access-control/history')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
  });
});

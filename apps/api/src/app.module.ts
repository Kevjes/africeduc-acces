import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { BadgesModule } from './badges/badges.module';
import { AccessControlModule } from './access-control/access-control.module';
import { WebauthnModule } from './webauthn/webauthn.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    BadgesModule,
    AccessControlModule,
    WebauthnModule,
  ],
  providers: [
    // JwtAuthGuard est global : chaque route est protégée par défaut, sauf
    // celles marquées explicitement @Public() (login, refresh, logout).
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}

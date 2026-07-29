import { Module } from '@nestjs/common';
import { WebauthnService } from './webauthn.service';
import { WebauthnController } from './webauthn.controller';
import { DiscoverableChallengeStore } from './discoverable-challenge.store';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [WebauthnController],
  providers: [WebauthnService, DiscoverableChallengeStore],
})
export class WebauthnModule {}

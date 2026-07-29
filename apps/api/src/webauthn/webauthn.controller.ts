import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { WebauthnService } from './webauthn.service';
import { VerifyRegistrationDto } from './dto/verify-registration.dto';
import { AuthenticationOptionsDto } from './dto/authentication-options.dto';
import { VerifyAuthenticationDto } from './dto/verify-authentication.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AppJwtPayload } from '../common/types/jwt-payload.type';
import { setRefreshCookie } from '../common/utils/refresh-cookie';

@UseGuards(JwtAuthGuard)
@Controller('webauthn')
export class WebauthnController {
  constructor(
    private readonly webauthnService: WebauthnService,
    private readonly config: ConfigService,
  ) {}

  @Get('registration/options')
  getRegistrationOptions(@CurrentUser() user: AppJwtPayload) {
    return this.webauthnService.generateRegistrationOptionsFor(user.sub);
  }

  @Post('registration/verify')
  verifyRegistration(@CurrentUser() user: AppJwtPayload, @Body() dto: VerifyRegistrationDto) {
    return this.webauthnService.verifyRegistration(user.sub, dto.response);
  }

  @Get('credentials')
  listCredentials(@CurrentUser() user: AppJwtPayload) {
    return this.webauthnService.listCredentials(user.sub);
  }

  @Delete('credentials/:id')
  removeCredential(@CurrentUser() user: AppJwtPayload, @Param('id') id: string) {
    return this.webauthnService.removeCredential(user.sub, id);
  }

  // Le login par passkey est un mode d'authentification alternatif : ces
  // routes doivent rester accessibles sans JWT préalable, comme /auth/login.

  /** Variante avec email : restreint le choix aux passkeys de ce compte. */
  @Public()
  @Post('authentication/options')
  @HttpCode(HttpStatus.OK)
  getAuthenticationOptions(@Body() dto: AuthenticationOptionsDto) {
    return this.webauthnService.generateAuthenticationOptionsFor(dto.email);
  }

  /** Variante "discoverable" : aucun email requis, le navigateur propose
   * directement les passkeys enregistrées sur cet appareil pour ce site. */
  @Public()
  @Post('authentication/discoverable-options')
  @HttpCode(HttpStatus.OK)
  getDiscoverableAuthenticationOptions() {
    return this.webauthnService.generateDiscoverableAuthenticationOptions();
  }

  @Public()
  @Post('authentication/verify')
  @HttpCode(HttpStatus.OK)
  async verifyAuthentication(@Body() dto: VerifyAuthenticationDto, @Res({ passthrough: true }) res: Response) {
    const { tokens, user } = dto.email
      ? await this.webauthnService.verifyAuthentication(dto.email, dto.response)
      : await this.webauthnService.verifyDiscoverableAuthentication(dto.response);

    setRefreshCookie(res, this.config, tokens.refreshToken);

    return { accessToken: tokens.accessToken, user };
  }
}

import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AccessControlService } from './access-control.service';
import { VerifyBadgeDto } from './dto/verify-badge.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AppJwtPayload } from '../common/types/jwt-payload.type';

@UseGuards(JwtAuthGuard)
@Controller('access-control')
export class AccessControlController {
  constructor(private readonly accessControlService: AccessControlService) {}

  // Vérifier un badge (scan QR ou saisie manuelle) est une opération de contrôle
  // d'accès : réservée à l'ADMIN, comme le reste de la gestion des accès physiques.
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Post('verify')
  verify(@Body() dto: VerifyBadgeDto, @CurrentUser() user: AppJwtPayload) {
    return this.accessControlService.verify(dto.input, user.sub);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Get('history')
  getGlobalHistory(@Query('take') take?: string) {
    return this.accessControlService.getGlobalHistory(take ? Number(take) : undefined);
  }

  @Get('history/me')
  getMyHistory(@CurrentUser() user: AppJwtPayload, @Query('take') take?: string) {
    return this.accessControlService.getHistoryForUser(user.sub, take ? Number(take) : undefined);
  }
}

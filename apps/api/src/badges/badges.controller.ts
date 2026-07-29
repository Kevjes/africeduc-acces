import { Controller, Get, UseGuards } from '@nestjs/common';
import { BadgesService } from './badges.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AppJwtPayload } from '../common/types/jwt-payload.type';

@UseGuards(JwtAuthGuard)
@Controller('me/badge')
export class BadgesController {
  constructor(private readonly badgesService: BadgesService) {}

  @Get()
  getMyBadge(@CurrentUser() user: AppJwtPayload) {
    return this.badgesService.getForUser(user.sub);
  }
}

import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AppJwtPayload } from '../../common/types/jwt-payload.type';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AppJwtPayload => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

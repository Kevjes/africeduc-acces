import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

export const REFRESH_COOKIE_NAME = 'refresh_token';

export function setRefreshCookie(res: Response, config: ConfigService, token: string) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.get('NODE_ENV') === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

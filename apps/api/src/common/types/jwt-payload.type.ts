import { Role } from '@prisma/client';

export interface AppJwtPayload {
  sub: string;
  email: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user: AppJwtPayload;
}

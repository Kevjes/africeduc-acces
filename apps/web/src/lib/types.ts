export type Role = 'ADMIN' | 'USER';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Badge {
  id: string;
  status: 'ACTIVE' | 'DISABLED';
  createdAt: string;
  expiresAt: string | null;
  holder: { fullName: string; email: string };
  qrCode: string;
}

export type AccessResult = 'VALID' | 'EXPIRED' | 'DISABLED' | 'UNKNOWN' | 'USER_DISABLED';

export interface VerificationOutcome {
  result: AccessResult;
  message: string;
  badge?: {
    id: string;
    status: string;
    holderName: string;
    createdAt: string;
    expiresAt: string | null;
  };
}

export interface AccessLogEntry {
  id: string;
  scannedInput: string;
  result: AccessResult;
  createdAt: string;
  badge?: { user: { fullName: string; email: string } } | null;
  scannedByUser?: { fullName: string; email: string } | null;
}

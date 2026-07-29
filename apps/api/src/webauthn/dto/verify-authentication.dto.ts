import { IsEmail, IsObject, IsOptional } from 'class-validator';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';

export class VerifyAuthenticationDto {
  /** Absent quand l'utilisateur se connecte via une passkey "discoverable"
   * (choisie directement dans la popup native, sans email préalable) : dans
   * ce cas le compte est retrouvé via `response.userHandle`. */
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsObject()
  response: AuthenticationResponseJSON;
}

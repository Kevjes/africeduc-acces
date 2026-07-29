import { IsObject } from 'class-validator';
import type { RegistrationResponseJSON } from '@simplewebauthn/server';

export class VerifyRegistrationDto {
  @IsObject()
  response: RegistrationResponseJSON;
}

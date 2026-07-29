import { IsString, MinLength } from 'class-validator';

export class VerifyBadgeDto {
  /** Contenu brut scanné (QR signé) ou UUID saisi manuellement. */
  @IsString()
  @MinLength(1)
  input: string;
}

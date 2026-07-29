import { signBadgeId, verifySignedBadgeToken } from './qr-signer';

const SECRET = 'secret-de-test-32-caracteres-minimum';

describe('qr-signer', () => {
  it('produit un token signé vérifiable avec le bon secret', () => {
    const badgeId = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
    const token = signBadgeId(badgeId, SECRET);

    const result = verifySignedBadgeToken(token, SECRET);

    expect(result).not.toBeNull();
    expect(result?.badgeId).toBe(badgeId);
    expect(result?.isSignatureValid).toBe(true);
  });

  it('rejette une signature falsifiée (badgeId modifié après signature)', () => {
    const token = signBadgeId('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', SECRET);
    const tampered = token.replace('aaaaaaaa', 'ffffffff');

    const result = verifySignedBadgeToken(tampered, SECRET);

    expect(result?.isSignatureValid).toBe(false);
  });

  it('rejette un token signé avec un secret différent', () => {
    const token = signBadgeId('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', SECRET);

    const result = verifySignedBadgeToken(token, 'un-autre-secret-completement-different');

    expect(result?.isSignatureValid).toBe(false);
  });

  it('retourne null pour un token sans séparateur', () => {
    expect(verifySignedBadgeToken('pas-de-point-du-tout', SECRET)).toBeNull();
  });
});

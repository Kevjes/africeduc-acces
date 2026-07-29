import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { VerificationOutcome } from '../../lib/types';
import { ResultBadge } from '../../components/ResultBadge';

const SCANNER_ELEMENT_ID = 'qr-scanner-viewport';

export function ScannerPage() {
  const [manualInput, setManualInput] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [outcome, setOutcome] = useState<VerificationOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  async function verify(input: string) {
    if (!input.trim()) return;
    setIsVerifying(true);
    setError(null);
    try {
      const res = await apiClient.post<VerificationOutcome>('/access-control/verify', { input });
      setOutcome(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossible de vérifier ce badge'));
      setOutcome(null);
    } finally {
      setIsVerifying(false);
    }
  }

  async function startCamera() {
    setError(null);
    const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
    scannerRef.current = scanner;
    try {
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          await stopCamera();
          setManualInput(decodedText);
          verify(decodedText);
        },
        undefined,
      );
      setIsCameraActive(true);
    } catch {
      setError('Caméra indisponible : utilisez la saisie manuelle ci-dessous.');
      setIsCameraActive(false);
    }
  }

  async function stopCamera() {
    const scanner = scannerRef.current;
    if (scanner) {
      try {
        await scanner.stop();
        scanner.clear();
      } catch {
        /* déjà arrêté */
      }
    }
    setIsCameraActive(false);
  }

  useEffect(() => {
    return () => {
      scannerRef.current?.stop().catch(() => undefined);
    };
  }, []);

  function handleManualSubmit(event: FormEvent) {
    event.preventDefault();
    verify(manualInput);
  }

  return (
    <section>
      <h1>Contrôle d&apos;accès</h1>
      <p>Scannez le QR code du badge ou saisissez son identifiant manuellement.</p>

      <div className="scanner-controls">
        {isCameraActive ? (
          <button type="button" onClick={stopCamera}>
            Arrêter la caméra
          </button>
        ) : (
          <button type="button" onClick={startCamera}>
            Activer la caméra
          </button>
        )}
      </div>

      <div id={SCANNER_ELEMENT_ID} className="scanner-viewport" />

      <form className="inline-form" onSubmit={handleManualSubmit}>
        <div className="form-row">
          <input
            type="text"
            placeholder="Identifiant du badge (UUID) ou contenu du QR"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
          />
          <button type="submit" disabled={isVerifying}>
            {isVerifying ? 'Vérification…' : 'Vérifier'}
          </button>
        </div>
      </form>

      {error && <p className="error-text">{error}</p>}

      {outcome && (
        <div className={`verification-result verification-result--${outcome.result.toLowerCase()}`}>
          <ResultBadge result={outcome.result} />
          <p>{outcome.message}</p>
          {outcome.badge && (
            <dl className="badge-meta">
              <dt>Titulaire</dt>
              <dd>{outcome.badge.holderName}</dd>
              <dt>Identifiant</dt>
              <dd className="badge-id">{outcome.badge.id}</dd>
            </dl>
          )}
        </div>
      )}
    </section>
  );
}

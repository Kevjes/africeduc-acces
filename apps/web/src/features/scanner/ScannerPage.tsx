import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { VerificationOutcome } from '../../lib/types';
import { ResultBadge } from '../../components/ResultBadge';
import { PageHeader } from '../../components/PageHeader';
import { IconCamera } from '../../components/icons';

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
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Contrôle d'accès"
        description="Scannez le QR code d'un badge ou saisissez son identifiant."
      />

      <div className="form-card">
        <div className="scanner-actions">
          {isCameraActive ? (
            <button type="button" className="btn btn-danger-ghost" onClick={stopCamera}>
              Arrêter la caméra
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={startCamera}>
              <IconCamera width={16} height={16} /> Activer la caméra
            </button>
          )}
        </div>

        <div id={SCANNER_ELEMENT_ID} className="scanner-frame" />

        <form className="form-row scanner-manual-row" onSubmit={handleManualSubmit}>
          <div className="field" style={{ flex: 1 }}>
            <label htmlFor="manual-input">Identifiant ou contenu du QR</label>
            <input
              id="manual-input"
              className="input mono"
              type="text"
              placeholder="ex. 1827c5eb-3f3e-427b-b7ca-8960fdf09884"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-ghost" disabled={isVerifying}>
            {isVerifying ? 'Vérification…' : 'Vérifier'}
          </button>
        </form>
      </div>

      {error && <p className="form-error">{error}</p>}

      {outcome && (
        <div className={`result-panel result-panel--${outcome.result.toLowerCase()}`}>
          <ResultBadge result={outcome.result} />
          <p className="result-panel-message">{outcome.message}</p>
          {outcome.badge && (
            <div className="result-panel-meta">
              <span>
                <strong>Titulaire</strong> — {outcome.badge.holderName}
              </span>
              <span className="mono">{outcome.badge.id}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

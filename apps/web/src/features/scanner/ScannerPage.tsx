import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { VerificationOutcome } from '../../lib/types';
import { ResultBadge } from '../../components/ResultBadge';
import { PageHeader } from '../../components/PageHeader';
import { IconCamera } from '../../components/icons';

const SCANNER_ELEMENT_ID = 'qr-scanner-viewport';

type CameraState = 'idle' | 'starting' | 'scanning' | 'detected' | 'unavailable';

export function ScannerPage() {
  const [manualInput, setManualInput] = useState('');
  const [cameraState, setCameraState] = useState<CameraState>('idle');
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
    setOutcome(null);
    setCameraState('starting');
    const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
    scannerRef.current = scanner;
    try {
      await scanner.start(
        { facingMode: 'environment' },
        // Pas de `qrbox` : la lib dessinerait son propre viewfinder générique.
        // Le flux vidéo occupe tout le conteneur, notre overlay de visée est
        // dessiné par-dessus en CSS pour rester cohérent avec le design system.
        { fps: 10 },
        async (decodedText) => {
          setCameraState('detected');
          setManualInput(decodedText);
          await verify(decodedText);
          await stopCamera();
        },
        undefined,
      );
      setCameraState('scanning');
    } catch {
      setError('Caméra indisponible ou accès refusé — utilisez la saisie manuelle ci-contre.');
      setCameraState('unavailable');
    }
  }

  async function stopCamera() {
    const scanner = scannerRef.current;
    if (scanner?.isScanning) {
      try {
        await scanner.stop();
        scanner.clear();
      } catch {
        /* déjà arrêté */
      }
    }
    setCameraState('idle');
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

  const isCameraLive = cameraState === 'starting' || cameraState === 'scanning' || cameraState === 'detected';

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Contrôle d'accès"
        description="Scannez le QR code d'un badge ou saisissez son identifiant manuellement."
      />

      <div className="scanner-layout">
        <div className="scanner-panel">
          <div className={`scanner-viewport scanner-viewport--${cameraState}`}>
            <div id={SCANNER_ELEMENT_ID} className="scanner-video-mount" />

            {isCameraLive && (
              <div className="scanner-reticle" aria-hidden="true">
                <span className="scanner-reticle-corner scanner-reticle-corner--tl" />
                <span className="scanner-reticle-corner scanner-reticle-corner--tr" />
                <span className="scanner-reticle-corner scanner-reticle-corner--bl" />
                <span className="scanner-reticle-corner scanner-reticle-corner--br" />
                {cameraState === 'scanning' && <span className="scanner-scanline" />}
              </div>
            )}

            {cameraState === 'detected' && (
              <div className="scanner-flash" aria-hidden="true">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 12.5l4.5 4.5L19 7"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            )}

            {cameraState === 'idle' && (
              <div className="scanner-placeholder">
                <IconCamera width={28} height={28} />
                <p>La caméra est en pause</p>
              </div>
            )}

            {cameraState === 'unavailable' && (
              <div className="scanner-placeholder scanner-placeholder--error">
                <IconCamera width={28} height={28} />
                <p>Caméra indisponible</p>
              </div>
            )}
          </div>

          <div className="scanner-status" role="status">
            {cameraState === 'starting' && 'Démarrage de la caméra…'}
            {cameraState === 'scanning' && 'Recherche d’un QR code — cadrez le badge dans le repère.'}
            {cameraState === 'detected' && 'QR code détecté, vérification en cours…'}
            {cameraState === 'idle' && 'Activez la caméra pour scanner un badge.'}
            {cameraState === 'unavailable' && 'Utilisez la saisie manuelle ci-contre.'}
          </div>

          <div className="scanner-actions">
            {isCameraLive ? (
              <button type="button" className="btn btn-danger-ghost" onClick={stopCamera}>
                Arrêter la caméra
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={startCamera}>
                <IconCamera width={16} height={16} /> Activer la caméra
              </button>
            )}
          </div>
        </div>

        <div className="scanner-side">
          <form className="form-card scanner-manual-card" onSubmit={handleManualSubmit}>
            <h2 className="form-card-title">Saisie manuelle</h2>
            <div className="field">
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

          {error && <p className="form-error">{error}</p>}

          {outcome && (
            <div className={`result-panel result-panel--${outcome.result.toLowerCase()} rise-in`}>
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

          {!outcome && !error && (
            <div className="scanner-hint">
              <p>Le résultat de la vérification s&apos;affichera ici, avec le statut du badge et son titulaire.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

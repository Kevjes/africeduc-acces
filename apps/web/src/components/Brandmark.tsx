interface BrandmarkProps {
  size?: number;
  className?: string;
}

/**
 * Glyphe de marque : un badge à encoche de lanière contenant un motif de
 * vérification (grille type QR). Dessiné à fond transparent — la forme du
 * badge porte suffisamment de silhouette pour ne pas avoir besoin d'un
 * cadre ou d'un fond coloré derrière elle. Utilise `currentColor` pour
 * s'adapter à n'importe quel contexte de texte.
 */
export function Brandmark({ size = 20, className }: BrandmarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.5 7.5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5V10h-7V7.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <rect x="8.5" y="10" width="15" height="16.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="11.4" y="13" width="3.4" height="3.4" rx="0.7" fill="currentColor" />
      <rect x="17.2" y="13" width="3.4" height="3.4" rx="0.7" fill="currentColor" />
      <rect x="11.4" y="18.1" width="3.4" height="3.4" rx="0.7" fill="currentColor" />
      <rect x="17.2" y="18.1" width="1.5" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="19.1" y="20" width="1.5" height="1.5" rx="0.4" fill="currentColor" />
    </svg>
  );
}

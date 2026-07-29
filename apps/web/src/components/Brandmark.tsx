interface BrandmarkProps {
  size?: number;
  className?: string;
}

/**
 * Glyphe de marque : un badge à encoche de lanière contenant un motif de QR
 * abstrait. Dessiné pour se lire à 16px (favicon) comme à 96px (login).
 * N'utilise que `currentColor` pour le fond et une couleur fixe pour le
 * glyphe clair, afin de rester lisible sur n'importe quel fond d'accent.
 */
export function Brandmark({ size = 20, className }: BrandmarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M11 8.5a2.5 2.5 0 0 1 2.5-2.5h5a2.5 2.5 0 0 1 2.5 2.5V10h1.5A2.5 2.5 0 0 1 25 12.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 7 23.5v-11A2.5 2.5 0 0 1 9.5 10H11V8.5Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path d="M13 8.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V10h-6V8.5Z" fill="currentColor" />
      <rect x="9.5" y="10" width="13" height="16" rx="2" fill="currentColor" />
      <rect x="12" y="12.6" width="3.2" height="3.2" rx="0.6" className="brandmark-cutout" />
      <rect x="16.8" y="12.6" width="3.2" height="3.2" rx="0.6" className="brandmark-cutout" />
      <rect x="12" y="17.4" width="3.2" height="3.2" rx="0.6" className="brandmark-cutout" />
      <rect x="16.8" y="17.4" width="1.4" height="1.4" rx="0.4" className="brandmark-cutout" />
      <rect x="18.6" y="19.2" width="1.4" height="1.4" rx="0.4" className="brandmark-cutout" />
      <rect x="12" y="21.6" width="8" height="1.4" rx="0.7" className="brandmark-cutout" opacity="0.55" />
    </svg>
  );
}

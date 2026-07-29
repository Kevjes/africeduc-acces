interface BrandMotifProps {
  className?: string;
}

/**
 * Motif décoratif dérivé de la grille de vérification du Brandmark — un
 * semis de carrés inégaux façon QR, pensé comme texture de fond plutôt que
 * comme icône. Volontairement irrégulier (tailles et espacements variés)
 * pour éviter l'effet "papier peint" d'une grille répétée mécaniquement.
 * À poser en fond avec `pointer-events: none`, jamais au premier plan.
 */
export function BrandMotif({ className }: BrandMotifProps) {
  return (
    <svg viewBox="0 0 360 360" fill="none" className={className} aria-hidden="true">
      <rect x="18" y="18" width="34" height="34" rx="6" fill="currentColor" />
      <rect x="64" y="18" width="16" height="16" rx="4" fill="currentColor" />
      <rect x="18" y="64" width="16" height="16" rx="4" fill="currentColor" />
      <rect x="46" y="52" width="10" height="10" rx="3" fill="currentColor" />

      <rect x="300" y="40" width="42" height="42" rx="7" fill="currentColor" />
      <rect x="270" y="60" width="18" height="18" rx="4" fill="currentColor" />
      <rect x="312" y="100" width="12" height="12" rx="3" fill="currentColor" />

      <rect x="40" y="220" width="28" height="28" rx="6" fill="currentColor" />
      <rect x="80" y="238" width="14" height="14" rx="4" fill="currentColor" />
      <rect x="18" y="258" width="12" height="12" rx="3" fill="currentColor" />

      <rect x="250" y="260" width="48" height="48" rx="8" fill="currentColor" />
      <rect x="228" y="316" width="18" height="18" rx="4" fill="currentColor" />
      <rect x="304" y="230" width="14" height="14" rx="4" fill="currentColor" />
      <rect x="290" y="318" width="10" height="10" rx="3" fill="currentColor" />

      <rect x="150" y="140" width="20" height="20" rx="4" fill="currentColor" />
      <rect x="178" y="160" width="10" height="10" rx="3" fill="currentColor" />
    </svg>
  );
}

// Un objet mince ne se montre pas par la tranche : la vue va et vient devant ses faces au lieu de faire le tour. Calcul pur.
export type SensDuTour = 1 | -1; // 1 : l'angle diminue, comme dans OrbitControls

// L'écart avec la face la plus proche, devant ou derrière. Entre -π/2 et π/2.
export const ecartDeFace = (azimut: number): number => azimut - Math.PI * Math.round(azimut / Math.PI);

// Au-delà de la limite, la vue revient ; en deçà, elle continue.
export function sensDuTour(azimut: number, limite: number, sens: SensDuTour): SensDuTour {
  const ecart = ecartDeFace(azimut);
  if (ecart >= limite) return 1;
  return ecart <= -limite ? -1 : sens;
}

// De quelle partie du cerveau le visiteur est-il le plus proche ? Calcul pur, sur un échantillon des sommets du modèle.
interface Trois { readonly x: number; readonly y: number; readonly z: number }
export interface Repere extends Trois { readonly partie: string }

const PAS_M = 0.001; // moins de 1 mm de chemin : la réponse ne change pas, on ne recalcule rien

export function creerVoisin(reperes: readonly Repere[]): (place: Trois) => string | null {
  const parties = [...new Set(reperes.map((r) => r.partie))];
  const rangs = Uint8Array.from(reperes, (r) => parties.indexOf(r.partie));
  const places = Float32Array.from(reperes.flatMap(({ x, y, z }) => [x, y, z]));
  let connue: { readonly place: Trois; readonly partie: string | null } | null = null;
  return ({ x, y, z }) => {
    if (connue && Math.hypot(x - connue.place.x, y - connue.place.y, z - connue.place.z) < PAS_M) return connue.partie;
    let [mieux, trouve] = [Infinity, -1];
    for (let i = 0; i < rangs.length; i += 1) {
      const [dx, dy, dz] = [(places[i * 3] ?? 0) - x, (places[i * 3 + 1] ?? 0) - y, (places[i * 3 + 2] ?? 0) - z];
      const carre = dx * dx + dy * dy + dz * dz;
      if (carre < mieux) [mieux, trouve] = [carre, i];
    }
    connue = { place: { x, y, z }, partie: parties[rangs[trouve] ?? -1] ?? null };
    return connue.partie;
  };
}

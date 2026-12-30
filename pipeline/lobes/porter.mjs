// Porte les lobes, tracés dans un volume de points de 1 mm, sur les sommets des modèles 3D du cerveau.
// Usage : node pipeline/lobes/porter.mjs <volume.json> <dossier des modèles> <finesse> [<finesse> ...]
// Écrit lobes-<finesse>.json à côté de chaque cerveau-<finesse>.glb : le modèle lui-même ne change pas.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { creerIo } from '../optimize/modele.mjs';

export const LOBES = ['frontal', 'parietal', 'temporal', 'occipital']; // étiquettes 1 à 4 ; 0 : aucun de ces lobes
const PORTEE_MM = 3; // plus loin de tout point du cortex, un sommet n'est dans aucun lobe : la coupe entre les hémisphères
const HORS_LOBE_MAX = 0.3; // au-delà, le volume et le modèle ne sont pas au même endroit
const SUITE_MAX = 255;

// Les places à regarder autour d'un point, de la plus proche à la plus lointaine.
const VOISINS = (() => {
  const n = Math.ceil(PORTEE_MM) + 1;
  const suite = Array.from({ length: 2 * n + 1 }, (_, i) => i - n);
  return suite.flatMap((i) => suite.flatMap((j) => suite.map((k) => ({ i, j, k, loin: Math.hypot(i, j, k) }))))
    .filter((v) => v.loin <= PORTEE_MM + 1).toSorted((a, b) => a.loin - b.loin);
})();

// Rend une fonction : place en millimètres dans le repère de l'IRM -> étiquette du point de cortex le plus proche.
export function lireVolume({ forme: [nx, ny, nz], origine_mm: origine }, etiquettes) {
  if (etiquettes.length !== nx * ny * nz) throw new Error('Volume des lobes incomplet');
  const lire = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? 0 : etiquettes[(i * ny + j) * nz + k]);
  return (place) => {
    const exact = place.map((v, axe) => v - origine[axe]);
    const [a, b, c] = exact.map(Math.round);
    let [mieux, trouvee] = [PORTEE_MM, 0];
    for (const { i, j, k, loin } of VOISINS) {
      if (loin > mieux + 1) break; // l'arrondi déplace le départ de moins d'un point
      const etiquette = lire(a + i, b + j, c + k);
      if (etiquette === 0) continue;
      const distance = Math.hypot(a + i - exact[0], b + j - exact[1], c + k - exact[2]);
      if (distance < mieux) [mieux, trouvee] = [distance, etiquette];
    }
    return trouvee;
  };
}

// Des sommets voisins se suivent dans le fichier : on écrit « étiquette, combien de fois ».
export function resserrer(etiquettes) {
  const octets = [];
  for (let i = 0; i < etiquettes.length;) {
    let n = 1;
    while (n < SUITE_MAX && i + n < etiquettes.length && etiquettes[i + n] === etiquettes[i]) n += 1;
    octets.push(etiquettes[i], n);
    i += n;
  }
  return Uint8Array.from(octets);
}

async function porter(io, fichier, volume) {
  const document = await io.read(fichier);
  return Object.fromEntries(Object.entries(volume.cotes).map(([piece, donnees]) => {
    const noeud = document.getRoot().listNodes().find((n) => n.getName() === piece);
    const places = noeud?.getMesh()?.listPrimitives()[0]?.getAttribute('POSITION');
    if (!places) throw new Error(`Pièce absente du modèle : ${piece}`);
    const chercher = lireVolume(volume, Uint8Array.from(Buffer.from(donnees, 'base64')));
    const m = noeud.getWorldMatrix();
    const etiquettes = Array.from({ length: places.getCount() }, (_, i) => {
      const [x, y, z] = places.getElement(i, []);
      const [sx, sy, sz] = [0, 1, 2].map((l) => (m[l] * x + m[4 + l] * y + m[8 + l] * z + m[12 + l]) * 1000);
      const lobe = chercher([sx, -sz, sy]); // la scène a Y vers le haut, l'IRM a Z vers le haut
      return lobe <= LOBES.length ? lobe : 0; // l'insula, au fond d'un pli, reste à part
    });
    const hors = etiquettes.filter((e) => e === 0).length / etiquettes.length;
    if (hors > HORS_LOBE_MAX) throw new Error(`${piece} : ${(100 * hors).toFixed(0)} % des sommets hors du cortex, le volume et le modèle ne se superposent pas`);
    const parts = [0, 1, 2, 3, 4].map((n) => `${((100 * etiquettes.filter((e) => e === n).length) / etiquettes.length).toFixed(1)} %`);
    console.log(path.basename(fichier), piece, `${etiquettes.length} sommets ; hors lobe, ${LOBES.join(', ')} :`, parts.join(', '));
    return [piece, { sommets: etiquettes.length, lobes: Buffer.from(resserrer(etiquettes)).toString('base64') }];
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [source, dossier, ...finesses] = process.argv.slice(2);
  if (!source || !dossier || finesses.length === 0) throw new Error('Usage : node porter.mjs <volume.json> <dossier des modèles> <finesse> [...]');
  const volume = JSON.parse(await readFile(source, 'utf8'));
  const io = await creerIo();
  for (const finesse of finesses) {
    const pieces = await porter(io, path.join(dossier, `cerveau-${finesse}.glb`), volume);
    const texte = `${JSON.stringify({ lobes: LOBES, pieces })}\n`;
    await writeFile(path.join(dossier, `lobes-${finesse}.json`), texte);
    console.log(`lobes-${finesse}.json`, Buffer.byteLength(texte), 'octets');
  }
}

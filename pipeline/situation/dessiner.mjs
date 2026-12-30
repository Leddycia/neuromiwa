// Dessine le petit cerveau du repère « Vous êtes ici » : notre vrai modèle, vu du côté droit, l'avant à droite.
// Usage : node pipeline/situation/dessiner.mjs <cerveau.glb> <lobes.json> <image.webp> <zones.json>
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { creerIo } from '../optimize/modele.mjs';
import { LOBES } from '../lobes/porter.mjs';
import { contours, flouter } from './contours.mjs';

// L'outil d'images que Next apporte déjà : rien de plus à installer.
const duSite = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const sharp = createRequire(duSite.resolve('next/package.json'))('sharp');

const FIN = 3; // points par millimètre pour le calcul
const MARGE_MM = 4;
const LARGEUR = 288; // points de l'image : le repère fait 96 points d'écran au plus
const FLOU_MM = 1.6; // les limites sont adoucies : à cette taille, un pli de 1 mm ne se voit pas
const CREUX_MM = 2.5; // autour de chaque point, de quoi savoir s'il est au fond d'un sillon
const LUMIERE = [0.62, 0.68, 0.39]; // d'en haut, un peu de l'avant ; dans le repère (vers l'œil, haut, avant)
const TEINTE = [226, 170, 150];
export const CORTEX = 'cortex';
const HEMISPHERES = ['hemisphere-gauche', 'hemisphere-droit'];
const DESSOUS = { 'cervelet-gauche': 'cervelet', 'cervelet-droit': 'cervelet', 'tronc-cerebral': 'tronc-cerebral' };

const zoneDe = (piece, lobe) => DESSOUS[piece] ?? (lobe > 0 ? `lobe-${LOBES[lobe - 1]}` : CORTEX);

// Les triangles, en millimètres : u vers l'avant, v vers le bas, w vers l'œil.
async function lireTriangles(modele, lobes) {
  const document = await (await creerIo()).read(modele);
  return document.getRoot().listNodes().filter((n) => HEMISPHERES.includes(n.getName()) || n.getName() in DESSOUS).flatMap((noeud) => {
    const piece = noeud.getName();
    const primitive = noeud.getMesh().listPrimitives()[0];
    const places = primitive.getAttribute('POSITION');
    const indices = primitive.getIndices();
    const siennes = lobes.pieces[piece] ? derouler(lobes.pieces[piece]) : null;
    if (siennes && siennes.length !== places.getCount()) throw new Error(`Les lobes ne vont pas avec ce modèle : ${piece}`);
    const m = noeud.getWorldMatrix();
    const sommets = Array.from({ length: places.getCount() }, (_, i) => {
      const [x, y, z] = places.getElement(i, []);
      const [sx, sy, sz] = [0, 1, 2].map((l) => (m[l] * x + m[4 + l] * y + m[8 + l] * z + m[12 + l]) * 1000);
      return { u: -sz, v: -sy, w: sx, zone: zoneDe(piece, siennes?.[i] ?? 0) };
    });
    return Array.from({ length: indices.getCount() / 3 }, (_, t) => [0, 1, 2].map((k) => sommets[indices.getScalar(t * 3 + k)]));
  });
}

export function derouler({ sommets, lobes }) {
  const paires = Uint8Array.from(Buffer.from(lobes, 'base64'));
  return Uint8Array.from(Array.from({ length: paires.length / 2 }, (_, i) => Array(paires[2 * i + 1]).fill(paires[2 * i])).flat()).subarray(0, sommets);
}

// Ce que l'on voit depuis la droite : pour chaque point de l'image, la surface la plus proche.
export function peindre(triangles, cadre) {
  const { largeur, hauteur, u0, v0 } = cadre;
  const fond = new Float32Array(largeur * hauteur).fill(-Infinity);
  const zones = Array(largeur * hauteur).fill(null);
  for (const [a, b, c] of triangles) {
    const [ax, ay, bx, by, cx, cy] = [a, b, c].flatMap((p) => [(p.u - u0) * FIN, (p.v - v0) * FIN]);
    const aire = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (aire === 0) continue;
    for (let y = Math.ceil(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y += 1) {
      for (let x = Math.ceil(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x += 1) {
        const pb = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / aire;
        const pc = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / aire;
        const pa = 1 - pb - pc;
        if (pa < 0 || pb < 0 || pc < 0) continue;
        const w = pa * a.w + pb * b.w + pc * c.w;
        const rang = y * largeur + x;
        if (w <= fond[rang]) continue;
        fond[rang] = w;
        zones[rang] = pa >= pb && pa >= pc ? a.zone : pb >= pc ? b.zone : c.zone;
      }
    }
  }
  return { fond, zones };
}

// Le relief : la lumière d'en haut, et l'ombre au fond des sillons.
function eclairer({ fond, zones }, { largeur, hauteur }) {
  const vu = Float32Array.from(zones, (z) => (z ? 1 : 0));
  const profondeur = Float32Array.from(fond, (w) => (Number.isFinite(w) ? w : 0));
  const lisse = flouter(profondeur, largeur, hauteur, 0.35 * FIN);
  const [autour, compte] = [flouter(profondeur, largeur, hauteur, CREUX_MM * FIN), flouter(vu, largeur, hauteur, CREUX_MM * FIN)];
  const points = Buffer.alloc(largeur * hauteur * 4);
  zones.forEach((zone, i) => {
    if (!zone) return;
    const pente = (a, b) => (zones[a] && zones[b] ? Math.min(3, Math.max(-3, ((lisse[b] - lisse[a]) * FIN) / 2)) : 0);
    const [du, dv] = [pente(i - 1, i + 1), pente(i - largeur, i + largeur)];
    const norme = Math.hypot(1, du, dv);
    const jour = Math.max(0, (LUMIERE[0] + LUMIERE[1] * dv - LUMIERE[2] * du) / norme);
    const creux = Math.min(1, Math.max(0, (autour[i] / compte[i] - profondeur[i]) / 5));
    const clarte = (0.28 + 0.72 * jour) * (1 - 0.72 * creux);
    TEINTE.forEach((t, k) => { points[i * 4 + k] = Math.round(Math.min(255, t * clarte)); });
    points[i * 4 + 3] = 255;
  });
  return points;
}

// Le contour de chaque zone, et le milieu de ce qu'on en voit.
function tracer(zones, { largeur, hauteur, u0, v0 }) {
  const noms = [...new Set(zones.filter(Boolean))].filter((n) => n !== CORTEX).toSorted();
  const tout = [...noms.map((nom) => [nom, (z) => z === nom]), [CORTEX, (z) => z !== null && (z === CORTEX || z.startsWith('lobe-'))]];
  return Object.fromEntries(tout.map(([nom, dedans]) => {
    const masque = Float32Array.from(zones, (z) => (dedans(z) ? 1 : 0));
    const rangs = zones.flatMap((z, i) => (dedans(z) ? [i] : []));
    const milieu = [rangs.reduce((s, i) => s + (i % largeur), 0), rangs.reduce((s, i) => s + Math.floor(i / largeur), 0)].map((s) => s / rangs.length / FIN);
    const lignes = contours(flouter(masque, largeur, hauteur, FLOU_MM * FIN), largeur, hauteur, FIN);
    const trace = lignes.map((l) => `M${l.map(([x, y]) => `${(x / FIN + u0).toFixed(1)} ${(y / FIN + v0).toFixed(1)}`).join('L')}Z`).join('');
    return [nom, { trace, milieu: [milieu[0] + u0, milieu[1] + v0].map((v) => Number(v.toFixed(1))) }];
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [modele, fichierLobes, image, sortie] = process.argv.slice(2);
  if (!modele || !fichierLobes || !image || !sortie) throw new Error('Usage : node dessiner.mjs <cerveau.glb> <lobes.json> <image.webp> <zones.json>');
  const triangles = await lireTriangles(modele, JSON.parse(await readFile(fichierLobes, 'utf8')));
  const bornes = triangles.flat().reduce((b, { u, v }) => [Math.min(b[0], u), Math.min(b[1], v), Math.max(b[2], u), Math.max(b[3], v)], [Infinity, Infinity, -Infinity, -Infinity]);
  const [u0, v0, u1, v1] = [Math.floor(bornes[0]) - MARGE_MM, Math.floor(bornes[1]) - MARGE_MM, Math.ceil(bornes[2]) + MARGE_MM, Math.ceil(bornes[3]) + MARGE_MM];
  const cadre = { u0, v0, largeur: (u1 - u0) * FIN, hauteur: (v1 - v0) * FIN };
  const vue = peindre(triangles, cadre);
  await mkdir(path.dirname(image), { recursive: true });
  const { size, height } = await sharp(eclairer(vue, cadre), { raw: { width: cadre.largeur, height: cadre.hauteur, channels: 4 } }).resize(LARGEUR).webp({ quality: 74, alphaQuality: 80, effort: 6 }).toFile(image);
  const texte = `${JSON.stringify({ cadre: [u0, v0, u1 - u0, v1 - v0], zones: tracer(vue.zones, cadre) }, null, 1)}\n`;
  await writeFile(sortie, texte);
  console.log(`${triangles.length} triangles ; image ${LARGEUR} x ${height}, ${size} octets ; zones ${Buffer.byteLength(texte)} octets, cadre ${u1 - u0} x ${v1 - v0} mm`);
}

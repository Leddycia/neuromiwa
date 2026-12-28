// Fait les images fixes de la version sans 3D (assets/legere/*.webp) : chaque structure isolée, chaque couche de l'entrée, et chaque étape de la transmission dans la synapse. Les inscrit au manifeste.
// Lancer depuis la racine, après la construction du site : node pipeline/legere/images.mjs
// Un autre site construit peut servir de modèle : SITE_ESSAIS=<dossier avec out/ et scripts/>
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const RACINE = path.resolve(import.meta.dirname, '../..');
const SITE = path.resolve(RACINE, process.env.SITE_ESSAIS ?? 'apps/web');
const PORT = 4198;
const FORMATS = [{ suffixe: '', width: 1280, height: 800, finesse: 1 }, { suffixe: '-etroite', width: 384, height: 832, finesse: 1.5 }];
// L'instant photographié : la caméra est arrivée depuis longtemps.
const SCENES = {
  cerveau: { instant: 64, qualite: 0.72, derive: 'neuromiwa-cerveau-v2-300k', licence: 'Angie-Reyna Leddycia Saint-Vil' },
  neurone: { instant: 64.4, qualite: 0.6, derive: 'neurone-fin', licence: 'CC BY 4.0 (tracé) ; Angie-Reyna Leddycia Saint-Vil (image)' },
  synapse: { instant: 64, qualite: 0.7, derive: 'synapse-fin', licence: 'CC BY 4.0 (relevé H01) ; Angie-Reyna Leddycia Saint-Vil (image)' },
};
// Les mêmes instants que les images fixes du mouvement réduit (packages/scenes/src/entree/trajet.ts), plus un pour le liquide.
const COUCHES = { peau: 7.9, os: 11, 'dure-mere': 13.6, liquide: 16, cortex: 20.9 };
const TRANSMISSION = 63.5; // la scène de la synapse en lance une seule, toutes les 7 s : celle-ci part à cet instant (packages/scenes/src/synapse/rythme.ts)
const REPOS = -0.3; // juste avant ce départ, la précédente est finie : la synapse est au repos
const FORCES = { faible: '-faible', moyenne: '', forte: '-forte' }; // les réglages du visiteur (packages/scenes/src/synapse/force.ts) ; celui de départ garde le nom simple
const ETIQUETTES = { mesure: 'Mesure', reconstruit: 'Reconstruit', schematique: 'Schematique' };

const lireListe = async (scene) => JSON.parse(await readFile(path.join(RACINE, `packages/scenes/src/${scene}/pieces.json`), 'utf8'));
const contenuDe = (donnees) => Buffer.from(donnees.split(',')[1], 'base64');
const adresse = (scene, finesse) => `http://localhost:${PORT}/fr/${scene}/?webgl=1&finesse=${finesse}`;

async function ouvrir(navigateur, { width, height, finesse }, preferences) {
  const contexte = await navigateur.newContext({ viewport: { width, height }, deviceScaleFactor: finesse });
  await contexte.addInitScript((choix) => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ ...choix, image: 'fine' })); }, preferences);
  return contexte.newPage();
}

// Chaque structure, isolée comme dans la visite. On note aussi où tombe son icône d'information.
async function photographierStructures(navigateur, format, scene) {
  const { instant, qualite } = SCENES[scene];
  const page = await ouvrir(navigateur, format, { entreeVue: true, mouvement: 'reduit' }); // aucune onde ne passe sur la structure
  await page.goto(adresse(scene, format.finesse));
  await page.locator('.visite[data-phase="prete"]').waitFor({ timeout: 40_000 });
  const images = [];
  for (const { id, fidelite, famille } of await lireListe(scene)) {
    const { donnees, place } = await page.evaluate(([point, secondes, q]) => {
      const { neuromiwa } = window;
      let vue = null;
      neuromiwa.choisir(null);
      neuromiwa.choisir(point);
      neuromiwa.regarder('depart');
      neuromiwa.figer(secondes - 4); // le trajet vers la structure est fini
      const oublier = neuromiwa.suivre([{ id: point, face: 'cerveau' }], ([p]) => { vue = p; });
      neuromiwa.figer(secondes);
      oublier();
      return { donnees: neuromiwa.toile.toDataURL('image/webp', q), place: vue };
    }, [id, instant, qualite]);
    if (!place) throw new Error(`Structure hors de l'image : ${id}`);
    images.push({
      id: `legere-${scene}-${id}${format.suffixe}`, nom: `${scene}-${id}${format.suffixe}.webp`, contenu: contenuDe(donnees), scene, sujet: `structure « ${id} » isolée`,
      etiquette: ETIQUETTES[fidelite ?? (famille === 'externe' ? 'mesure' : 'reconstruit')],
      place: { scene, id, format: format.suffixe ? 'etroite' : 'large', x: Number(place.x.toFixed(4)), y: Number(place.y.toFixed(4)) },
    });
  }
  await page.close();
  return images;
}

async function photographierCouches(navigateur, format) {
  const page = await ouvrir(navigateur, format, { entreeVue: false });
  await page.goto(adresse('cerveau', format.finesse));
  await page.locator('.visite[data-moteur="true"][data-phase="prete"]').waitFor({ timeout: 40_000 });
  const images = [];
  for (const [id, secondes] of Object.entries(COUCHES)) {
    const donnees = await page.evaluate(([s, q]) => {
      const { neuromiwa } = window;
      neuromiwa.figer(s);
      return neuromiwa.toile.toDataURL('image/webp', q);
    }, [secondes, SCENES.cerveau.qualite]);
    images.push({ id: `legere-entree-${id}${format.suffixe}`, nom: `entree-${id}${format.suffixe}.webp`, contenu: contenuDe(donnees), scene: 'cerveau', sujet: `couche « ${id} » de l'entrée`, etiquette: ETIQUETTES.schematique });
  }
  await page.close();
  return images;
}

// La transmission, vue de face comme l'image générale de la synapse : les images se succèdent sans que rien d'autre ne bouge.
// Une série par force. Au repos, le réglage de départ n'a pas besoin d'image : l'image générale le montre.
async function photographierTransmission(navigateur, format) {
  const page = await ouvrir(navigateur, format, { entreeVue: true });
  await page.goto(adresse('synapse', format.finesse));
  await page.locator('.visite[data-phase="prete"]').waitFor({ timeout: 40_000 });
  const images = [];
  const etapes = JSON.parse(await readFile(path.join(RACINE, 'packages/scenes/src/synapse/etapes.json'), 'utf8'));
  const vues = Object.entries(FORCES).flatMap(([force, suite]) => [...(suite ? [{ id: 'repos', age: REPOS }] : []), ...etapes].map(({ id, age }) => ({ force, etape: id, nom: `transmission-${id}${suite}${format.suffixe}`, age })));
  for (const { force, etape, nom, age } of vues) {
    const donnees = await page.evaluate(([s, q, f]) => {
      const { neuromiwa } = window;
      neuromiwa.regler(f);
      neuromiwa.regarder('depart');
      neuromiwa.figer(60); // le trajet vers la vue de départ est fini, et la force est atteinte
      neuromiwa.figer(s);
      return neuromiwa.toile.toDataURL('image/webp', q);
    }, [TRANSMISSION + age, SCENES.synapse.qualite, force]);
    images.push({ id: `legere-${nom}`, nom: `${nom}.webp`, contenu: contenuDe(donnees), scene: 'synapse', sujet: `transmission, étape « ${etape} », synapse ${force}`, etiquette: ETIQUETTES.schematique });
  }
  await page.close();
  return images;
}

async function inscrire(images) {
  await mkdir(path.join(RACINE, 'assets/legere'), { recursive: true });
  const fiches = await Promise.all(images.map(async ({ id, nom, contenu, scene, sujet, etiquette }) => {
    const fichier = `assets/legere/${nom}`;
    await writeFile(path.join(RACINE, fichier), contenu);
    return {
      id, fichier, derive_de: SCENES[scene].derive, octets: contenu.length, sha256: createHash('sha256').update(contenu).digest('hex'), licence: SCENES[scene].licence, etiquette_fidelite: etiquette,
      modifications: [`${sujet}, image fixe sans interface`], statut: 'affichée dans la version sans 3D',
    };
  }));
  const chemin = path.join(RACINE, 'assets/manifest.json');
  const manifeste = JSON.parse(await readFile(chemin, 'utf8'));
  const autres = manifeste.assets.filter((a) => !a.id.startsWith('legere-'));
  await writeFile(chemin, `${JSON.stringify({ ...manifeste, assets: [...autres, ...fiches] }, null, 2)}\n`);
  return fiches;
}

// La place de chaque structure dans son image, de 0 à 1 depuis le coin haut gauche : le site y pose l'icône d'information quand il n'y a pas de 3D.
async function noterPlaces(images) {
  const places = images.flatMap(({ place }) => (place ? [place] : []));
  const formatsDe = (scene, id) => Object.fromEntries(places.filter((p) => p.scene === scene && p.id === id).map(({ format, x, y }) => [format, { x, y }]));
  const parScene = Object.fromEntries(Object.keys(SCENES).map((scene) => [scene, Object.fromEntries([...new Set(places.filter((p) => p.scene === scene).map((p) => p.id))].map((id) => [id, formatsDe(scene, id)]))]));
  await writeFile(path.join(RACINE, 'packages/scenes/src/places-fixes.json'), `${JSON.stringify(parScene, null, 1)}\n`);
}

const serveur = spawn(process.execPath, [path.join(SITE, 'scripts/servir.mjs'), String(PORT)], { stdio: 'ignore' });
try {
  await new Promise((r) => { setTimeout(r, 800); });
  const navigateur = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    const images = (await Promise.all(FORMATS.map(async (format) => [
      ...await photographierStructures(navigateur, format, 'cerveau'),
      ...await photographierStructures(navigateur, format, 'neurone'),
      ...await photographierStructures(navigateur, format, 'synapse'),
      ...await photographierCouches(navigateur, format),
      ...await photographierTransmission(navigateur, format),
    ]))).flat();
    const fiches = await inscrire(images);
    await noterPlaces(images);
    const total = fiches.reduce((somme, f) => somme + f.octets, 0);
    console.log(`${fiches.length} images, ${(total / 1e6).toFixed(2)} Mo ; la plus lourde : ${Math.max(...fiches.map((f) => f.octets))} octets`);
  } finally { await navigateur.close(); }
} finally { serveur.kill(); }

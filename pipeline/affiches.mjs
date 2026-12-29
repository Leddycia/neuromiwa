// Les images fixes d'une scène (assets/affiches/<scene>/*.webp), prises depuis le site construit, puis inscrites au manifeste.
// Appelé par pipeline/{cortex,neurone,synapse,canaux}/affiches.mjs, à lancer depuis la racine après la construction du site.
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const RACINE = path.resolve(import.meta.dirname, '..');
const PORT = 4197;
const FORMATS = [['', 1280, 800, 1], ['-etroite', 384, 832, 2]];
const QUALITE = 0.68;

async function photographier(navigateur, [suffixe, width, height, finesse], { scene, instant, cerveau, machine }) {
  const page = await navigateur.newPage({ viewport: { width, height }, deviceScaleFactor: finesse });
  await page.goto(`http://localhost:${PORT}/fr/${scene}/?webgl=1&finesse=${finesse}`);
  await page.locator('.visite[data-phase="prete"]').waitFor({ timeout: 40_000 });
  const images = [];
  for (const [id, nom, part, sujet] of [[`affiche-${scene}`, 'affiche', 1, cerveau], [`affiche-${scene}-machine`, 'machine', 0, machine]]) {
    const donnees = await page.evaluate(([coupe, qualite, repos]) => {
      const { neuromiwa } = window;
      neuromiwa.couper(coupe);
      neuromiwa.regarder('depart');
      neuromiwa.figer(60); // le trajet vers la vue de départ est fini
      neuromiwa.figer(repos); // entre deux impulsions
      return neuromiwa.toile.toDataURL('image/webp', qualite);
    }, [part, QUALITE, instant]);
    images.push({ id: `${id}${suffixe}`, nom: `${nom}${suffixe}.webp`, sujet, contenu: Buffer.from(donnees.split(',')[1], 'base64') });
  }
  await page.close();
  return images;
}

// « nom » : la scène dans une phrase (« du neurone ») ; « origine » : ce que couvre la licence des données (« tracé »).
export async function refaireAffiches({ scene, nom: nomme, origine, licence = 'CC BY 4.0', ...vues }) {
  const serveur = spawn(process.execPath, [path.join(RACINE, 'apps/web/scripts/servir.mjs'), String(PORT)], { stdio: 'ignore' });
  try {
    await new Promise((r) => { setTimeout(r, 800); });
    const navigateur = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
    const images = (await Promise.all(FORMATS.map((f) => photographier(navigateur, f, { scene, ...vues })))).flat();
    await navigateur.close();
    await mkdir(path.join(RACINE, `assets/affiches/${scene}`), { recursive: true });
    const fiches = await Promise.all(images.map(async ({ id, nom, sujet, contenu }) => {
      const fichier = `assets/affiches/${scene}/${nom}`;
      await writeFile(path.join(RACINE, fichier), contenu);
      return {
        id, fichier, derive_de: `${scene}-fin`, octets: contenu.length, sha256: createHash('sha256').update(contenu).digest('hex'), licence: `${licence} (${origine}) ; Angie-Reyna Leddycia Saint-Vil (image)`, etiquette_fidelite: 'Schematique',
        modifications: [`${sujet}, sans interface`], statut: `affichée avant la 3D ${nomme}`,
      };
    }));
    const adresse = path.join(RACINE, 'assets/manifest.json');
    const manifeste = JSON.parse(await readFile(adresse, 'utf8'));
    const autres = manifeste.assets.filter((a) => !fiches.some((f) => f.id === a.id));
    await writeFile(adresse, `${JSON.stringify({ ...manifeste, assets: [...autres, ...fiches] }, null, 2)}\n`);
    console.log(fiches.map((f) => `${f.fichier} : ${f.octets} octets`).join('\n'));
  } finally { serveur.kill(); }
}

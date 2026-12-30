// Copie les fichiers 3D publiés dans le site, après contrôle de leur empreinte et de leur statut dans le manifeste.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const RACINE = path.resolve(import.meta.dirname, '../../..');
// Le nom du dossier change à chaque nouvelle version du modèle : les visiteurs ne gardent jamais un ancien fichier.
const PUBLIES = {
  'miroir-v2': ['affiche-machine', 'affiche-machine-etroite', 'affiche-silhouette', 'affiche-silhouette-etroite', 'affiche-reseau'],
  'cerveau-v2': ['neuromiwa-cerveau-v2-300k', 'neuromiwa-cerveau-v2-150k', 'neuromiwa-proximite', 'neuromiwa-faisceaux', 'neuromiwa-lobes-300k', 'neuromiwa-lobes-150k', 'neuromiwa-arteres', 'decor-cavite-4k', 'decor-cavite-2k', 'decor-tissu-4k', 'decor-tissu-2k', 'affiche-cerveau', 'affiche-cerveau-etroite',
  'decor-machine-4k', 'decor-machine-2k', 'entree-tete', 'affiche-tete', 'affiche-tete-etroite'],
  'situation-v1': ['situation-cerveau'],
  'neurone-v1': ['neurone-fin', 'neurone-leger', 'affiche-neurone', 'affiche-neurone-etroite', 'affiche-neurone-machine', 'affiche-neurone-machine-etroite'],
  'synapse-v1': ['synapse-fin', 'synapse-leger', 'affiche-synapse', 'affiche-synapse-etroite', 'affiche-synapse-machine', 'affiche-synapse-machine-etroite'],
  'cortex-v1': ['cortex-fin', 'cortex-leger', 'cellules-cortex-fin', 'cellules-cortex-leger', 'affiche-cortex', 'affiche-cortex-etroite', 'affiche-cortex-machine', 'affiche-cortex-machine-etroite'],
  'canaux-v1': ['canaux-fin', 'canaux-leger', 'affiche-canaux', 'affiche-canaux-etroite', 'affiche-canaux-machine', 'affiche-canaux-machine-etroite'],
};

const { assets } = JSON.parse(await readFile(path.join(RACINE, 'assets/manifest.json'), 'utf8'));
const FIXES = { 'legere-v1': assets.filter((a) => a.id.startsWith('legere-')).map((a) => a.id) }; // les images de la version sans 3D (pipeline/legere)
const DOSSIERS = { ...PUBLIES, ...FIXES };
const sortie = (dossier) => path.join(RACINE, 'apps/web/public/3d', dossier);
await Promise.all(Object.keys(DOSSIERS).map((dossier) => mkdir(sortie(dossier), { recursive: true })));
const demandes = Object.entries(DOSSIERS).flatMap(([dossier, ids]) => ids.map((id) => ({ dossier, id })));
const tailles = await Promise.all(demandes.map(async ({ dossier, id }) => {
  const fiche = assets.find((a) => a.id === id);
  if (!fiche) throw new Error(`Absent du manifeste : ${id}`);
  if (/jamais publi/i.test(fiche.statut ?? '')) throw new Error(`Interdit de publication : ${id}`);
  const contenu = await readFile(path.join(RACINE, fiche.fichier));
  if (createHash('sha256').update(contenu).digest('hex') !== fiche.sha256) throw new Error(`Empreinte différente du manifeste : ${fiche.fichier}`);
  await writeFile(path.join(sortie(dossier), path.basename(fiche.fichier)), contenu);
  return contenu.length;
}));
console.log(`${tailles.length} fichiers 3D contrôlés et copiés, ${(tailles.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} Mo`);

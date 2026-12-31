// Après la construction : protège chaque page, écrit les en-têtes de l'hébergeur, la liste du code 3D et les fichiers des moteurs de recherche.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { codeDeLaVisite } from './avance.mjs';
import { CACHE_LONG, ENTETES, proteger } from './entetes.mjs';
import { planDuSite, robots } from './moteurs.mjs';

const SORTIE = path.resolve(import.meta.dirname, '../out');
const pages = (await readdir(SORTIE, { recursive: true })).filter((f) => f.endsWith('.html'));
if (pages.length === 0) throw new Error('Aucune page construite');
const contenus = await Promise.all(pages.map(async (f) => {
  const chemin = path.join(SORTIE, f);
  const html = await readFile(chemin, 'utf8');
  await writeFile(chemin, proteger(html));
  return html;
}));
const bloc = (chemin, entetes) => `${chemin}\n${Object.entries(entetes).map(([n, v]) => `  ${n}: ${v}`).join('\n')}\n`;
await writeFile(path.join(SORTIE, '_headers'), [bloc('/*', ENTETES), bloc('/_next/static/*', { 'Cache-Control': CACHE_LONG }), bloc('/3d/*', { 'Cache-Control': CACHE_LONG })].join('\n'));
const visite = await readFile(path.join(SORTIE, 'fr/cerveau/index.html'), 'utf8');
const code = await codeDeLaVisite(visite, (nom) => readFile(path.join(SORTIE, '_next', nom), 'utf8'));
await writeFile(path.join(SORTIE, 'code-3d.json'), JSON.stringify(code));
const plan = planDuSite(contenus);
if (process.env.NEUROMIWA_ADRESSE && !plan) throw new Error('Site public sans aucune page visible des moteurs de recherche'); // l'outil de construction a changé de format
if (plan) await writeFile(path.join(SORTIE, 'sitemap.xml'), plan.xml);
await writeFile(path.join(SORTIE, 'robots.txt'), robots(plan));
console.log(`${pages.length} pages protégées, ${plan?.adresses.length ?? 0} dans le plan du site`);

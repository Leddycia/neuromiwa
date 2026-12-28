// Fabrique l'image montrée quand on partage un lien, une par langue, et l'icône de l'écran d'accueil du téléphone.
// À relancer si l'accueil change : node apps/web/scripts/servir.mjs 4180, puis node apps/web/scripts/partage.mjs http://localhost:4180
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const PUBLIC = path.resolve(import.meta.dirname, '../public');
const site = process.argv[2] ?? 'http://localhost:4180';
const ICONE_PX = 180;
// Rien à toucher sur une image : seuls restent le logo, le titre et les deux faces.
const EPURE = `.outils, .bas, .rang, .limite, main > p, .miroir input, .verdict-miroir, .miroir-nom { display: none !important; }
  .accueil main { padding: 0 48px 44px !important; max-width: 60rem !important; } .accueil main h1 { margin: 0 !important; font-size: 64px !important; }
  .entete { padding: 36px 48px !important; } .marque img { height: 44px !important; }`;

const navigateur = await chromium.launch({ channel: 'chrome' });
try {
  const contexte = await navigateur.newContext({ viewport: { width: 1200, height: 630 }, bypassCSP: true });
  await Promise.all(['fr', 'ht', 'en'].map(async (langue) => {
    const page = await contexte.newPage();
    await page.goto(`${site}/${langue}/`);
    await page.addStyleTag({ content: EPURE });
    await page.waitForTimeout(2500); // l'onde a commencé à traverser le miroir
    await page.screenshot({ path: path.join(PUBLIC, `partage-${langue}.jpg`), type: 'jpeg', quality: 84 });
  }));
  const page = await navigateur.newPage({ viewport: { width: ICONE_PX, height: ICONE_PX } });
  const icone = Buffer.from(await readFile(path.join(PUBLIC, 'icone.svg'))).toString('base64');
  await page.setContent(`<style>body{margin:0;background:#2a0d10}img{display:block;width:100vw}</style><img src="data:image/svg+xml;base64,${icone}">`);
  await page.locator('img').evaluate((image) => image.decode());
  await page.screenshot({ path: path.join(PUBLIC, 'icone-180.png') });
} finally { await navigateur.close(); }

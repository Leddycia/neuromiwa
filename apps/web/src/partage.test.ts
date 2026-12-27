import { readFileSync } from 'node:fs';
import { LANGUES } from '@neuromiwa/content/langues';
import { describe, expect, it } from 'vitest';
import { IMAGE_PARTAGE, partage } from './partage';

const lire = (nom: string): Buffer => readFileSync(new URL(`../public${nom}`, import.meta.url));
// Dans un JPEG, la taille suit le premier marqueur « début d'image » (SOF0 ou SOF2).
function tailleJpeg(image: Buffer): { width: number; height: number } {
  for (let i = 2; i < image.length; i += 2 + image.readUInt16BE(i + 2)) if ([0xc0, 0xc2].includes(image[i + 1] ?? 0)) return { height: image.readUInt16BE(i + 5), width: image.readUInt16BE(i + 7) };
  throw new Error('JPEG illisible');
}

describe('partage d’un lien', () => {
  it.each(LANGUES)('%s a sa propre image, à la bonne taille et légère', (langue) => {
    const { openGraph } = partage(langue, 'description');
    expect(openGraph).toMatchObject({ images: [{ url: `/partage-${langue}.jpg`, ...IMAGE_PARTAGE, alt: 'description' }] });
    const image = lire(`/partage-${langue}.jpg`);
    expect(tailleJpeg(image)).toEqual(IMAGE_PARTAGE);
    expect(image.length).toBeLessThan(300_000); // au-delà, certaines messageries ne l'affichent pas
  });
  it('l’icône de l’écran d’accueil mesure 180 points', () => {
    const icone = lire('/icone-180.png');
    expect([icone.readUInt32BE(16), icone.readUInt32BE(20)]).toEqual([180, 180]);
  });
});

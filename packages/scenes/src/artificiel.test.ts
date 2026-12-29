import { Vector3, type BufferGeometry } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { boule, lien } from './artificiel';

const point = (forme: BufferGeometry, nom: string, i: number): Vector3 => new Vector3().fromBufferAttribute(forme.getAttribute(nom), i);
const rangs = (forme: BufferGeometry): readonly number[] => Array.from({ length: forme.getAttribute('position').count }, (_, i) => i);

describe('les pièces artificielles, copies de deux modèles', () => {
  const LIENS = [[new Vector3(1, 2, 3), new Vector3(-2, 5, 1)], [new Vector3(0, 0, 1), new Vector3(0, 0, -4)], [new Vector3(), new Vector3(0, 0, 2)]] as const; // le deuxième part à l'opposé du modèle

  it.each(LIENS)('un lien va de %o à %o, avec le rayon demandé', (de, a) => {
    const forme = lien({ de, a, rayon: 0.2, poids: 0.7, role: 3 });
    const [axe, long] = [a.clone().sub(de).normalize(), a.distanceTo(de)];
    expect(forme.getAttribute('position').count).toBe(24 * 7 * 6);
    for (const i of rangs(forme)) {
      const depuis = point(forme, 'position', i).sub(de);
      const avance = depuis.dot(axe);
      const [u, poids, role] = point(forme, 'trajet', i).toArray();
      expect(depuis.addScaledVector(axe, -avance).length()).toBeCloseTo(0.2, 5);
      expect(u).toBeCloseTo(avance / long, 5);
      expect([poids, role]).toEqual([expect.closeTo(0.7, 5), 3]);
    }
  });

  it('la lumière vient bien de dehors : normales et faces regardent vers l’extérieur', () => {
    const [de, a] = LIENS[0];
    const forme = lien({ de, a, rayon: 0.2, poids: 1, role: 0 });
    const axe = a.clone().sub(de).normalize();
    for (const i of rangs(forme).filter((r) => r % 3 === 0)) {
      const depuis = point(forme, 'position', i).sub(de);
      const dehors = depuis.addScaledVector(axe, -depuis.dot(axe)).normalize();
      expect(point(forme, 'normal', i).dot(dehors)).toBeCloseTo(1, 4);
      const coins = [0, 1, 2].map((k) => point(forme, 'position', i + k)) as [Vector3, Vector3, Vector3];
      expect(coins[1].sub(coins[0]).cross(coins[2].sub(coins[0])).dot(dehors)).toBeGreaterThan(0);
    }
  });

  it('une boule est à sa place, avec son rayon, et ne change pas le modèle', () => {
    const lieu = new Vector3(4, -1, 2);
    boule(new Vector3(9, 9, 9), 5, 0, 1, 0);
    const forme = boule(lieu, 0.3, 1, 0.5, 2);
    rangs(forme).forEach((i) => { expect(point(forme, 'position', i).distanceTo(lieu)).toBeCloseTo(0.3, 5); expect(point(forme, 'normal', i).length()).toBeCloseTo(1, 4); });
    expect(point(forme, 'trajet', 0).toArray()).toEqual([1, 0.5, 2]);
  });
});

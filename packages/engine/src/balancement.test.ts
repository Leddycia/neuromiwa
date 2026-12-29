import { describe, expect, it } from 'vitest';
import { ecartDeFace, sensDuTour, type SensDuTour } from './balancement';

describe('va-et-vient', () => {
  it('mesure l’écart avec la face la plus proche', () => {
    expect([0, 0.4, -0.4, Math.PI, Math.PI - 0.3, 0.3 - Math.PI].map((a) => +ecartDeFace(a).toFixed(6))).toEqual([0, 0.4, -0.4, 0, -0.3, 0.3]);
  });
  it('fait demi-tour à la limite, des deux côtés et des deux faces', () => {
    expect([0.8, -0.8, Math.PI + 0.8, Math.PI - 0.8].map((a) => sensDuTour(a, 0.75, 1))).toEqual([1, -1, 1, -1]);
    expect(([1, -1] as const).map((s) => sensDuTour(0.2, 0.75, s))).toEqual([1, -1]);
  });
  it('ne montre jamais la tranche en tournant seul, même longtemps', () => {
    let [azimut, sens]: [number, SensDuTour] = [0.29, 1];
    for (let i = 0; i < 20_000; i += 1) {
      sens = sensDuTour(azimut, 0.75, sens);
      azimut -= sens * 0.01;
      expect(Math.abs(ecartDeFace(azimut))).toBeLessThan(0.77);
    }
  });
});

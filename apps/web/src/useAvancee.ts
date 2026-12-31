// L'avancée de l'entraînement, de la première à la dernière correction, en quelques secondes. Sans animation, on est tout de suite à la fin.
import { useCallback, useEffect, useState } from 'react';

const DUREE_MS = 4000;

// Les premières corrections changent beaucoup de choses : elles passent plus lentement que les dernières.
export function useAvancee(corrections: number, calme: boolean): readonly [number, () => void] {
  const [avancee, avancer] = useState(corrections); // la page écrite d'avance montre l'IA entraînée
  const [passage, passer] = useState(0);
  useEffect(() => {
    if (calme) { avancer(corrections); return undefined; }
    let image = 0;
    let debut: number | undefined;
    const suivre = (instant: number): void => {
      debut ??= instant;
      const part = Math.min((instant - debut) / DUREE_MS, 1);
      avancer(Math.round(corrections * part ** 2));
      if (part < 1) image = requestAnimationFrame(suivre);
    };
    image = requestAnimationFrame(suivre);
    return () => { cancelAnimationFrame(image); };
  }, [passage, calme, corrections]);
  // Le départ s'affiche tout de suite : sans cela, le résultat final paraîtrait un instant avant l'entraînement.
  return [avancee, useCallback(() => { if (!calme) avancer(0); passer((n) => n + 1); }, [calme])];
}

'use client';
// La carte où l'on règle le neurone artificiel : trois entrées, trois poids, et le calcul écrit en entier.
import { useEffect, useRef, type ReactNode } from 'react';
import type { Langue, Reference } from '@neuromiwa/content';
import { BORNES, calculer, changer, PAS, type Reglage } from '@neuromiwa/scenes/calcul';
import { Sources } from '@neuromiwa/ui';
import { ecrireCalcul, relatif } from './nombre';
import type { Textes } from './textes';

interface Proprietes {
  readonly langue: Langue;
  readonly textes: Textes['neuroneIA'];
  readonly reglage: Reglage;
  readonly sources: readonly Reference[];
  readonly titreSources: string;
  readonly fermer: string;
  readonly surRegler: (reglage: Reglage) => void;
  readonly surFermer: () => void;
}
const REGLAGES = [['valeur', 'entree'], ['poids', 'poids']] as const; // ce que l'on règle, et le texte qui le nomme

export function ReglageIA({ langue, textes, reglage, sources, titreSources, fermer, surRegler, surFermer }: Proprietes): ReactNode {
  const titre = useRef<HTMLHeadingElement>(null);
  useEffect(() => { titre.current?.focus({ preventScroll: true }); }, []); // le lecteur d'écran annonce la carte
  const { somme, resultat } = calculer(reglage);
  return (
    <section className="carte reglage-ia" aria-labelledby="reglage-ia-nom">
      <h2 id="reglage-ia-nom" ref={titre} tabIndex={-1}>{textes.titre}</h2>
      <button type="button" className="carte-fermer" aria-label={fermer} onClick={surFermer}>×</button>
      <div className="reglage-ia-entrees">
        {reglage.map((e, rang) => REGLAGES.map(([cle, nom]) => (
          <label key={`${cle} ${rang}`} data-cle={cle} data-negatif={e[cle] < 0}>
            <span>{textes[nom].replace('{n}', String(rang + 1))} <b>{relatif(langue, e[cle], 1)}</b></span>
            <input type="range" min={BORNES[cle].min} max={BORNES[cle].max} step={PAS} value={e[cle]} aria-label={textes[nom].replace('{n}', String(rang + 1))} aria-valuetext={relatif(langue, e[cle], 1)}
              onChange={(evenement) => { surRegler(changer(reglage, rang, cle, Number(evenement.target.value))); }} />
          </label>
        )))}
      </div>
      <p className="reglage-ia-calcul">{ecrireCalcul(langue, reglage, somme)}</p>
      <p className="reglage-ia-resultat" aria-live="polite">{textes.resultat.replace('{v}', relatif(langue, resultat, 2))}</p>
      <p>{textes.formule} <span aria-live="polite">{somme > 0 ? textes.positif : textes.nul}</span></p>
      <Sources titre={titreSources} sources={sources} />
      <p className="carte-note">{textes.note}</p>
    </section>
  );
}

'use client';
// L'entrée vue de la page : une phrase d'annonce, puis le nom de chaque couche. « Passer » est là du début à la fin.
// Sans 3D, c'est le visiteur qui avance, une image à la fois.
import { useEffect, useRef, type ReactNode } from 'react';
import type { Couche } from '@neuromiwa/content';
import type { Textes } from './textes';

interface Proprietes {
  readonly textes: Textes;
  readonly enCours: boolean;
  readonly couche: Couche | undefined;
  readonly attente: boolean; // le cerveau n'a pas fini de se charger
  readonly suivante?: { readonly derniere: boolean; readonly avancer: () => void } | undefined; // sans 3D seulement
  readonly surEntrer: () => void;
  readonly surPasser: () => void;
}

export function Traversee({ textes, enCours, couche, attente, suivante, surEntrer, surPasser }: Proprietes): ReactNode {
  const passer = useRef<HTMLButtonElement>(null);
  const avancer = useRef<HTMLButtonElement>(null);
  const t = textes.traversee;
  useEffect(() => { if (enCours) (avancer.current ?? passer.current)?.focus({ preventScroll: true }); }, [enCours]); // « Entrer » vient de disparaître
  return (
    <section className="traversee" aria-label={t.titre}>
      {enCours ? null : <p className="avertissement">{t.avertissement}</p>}
      <div className="couche" role="status">
        {enCours && couche ? (
          <>
            <p className="couche-nom"><strong>{couche.nom}</strong> {couche.chiffre ? <span>{couche.chiffre}</span> : null}</p>
            <p>{couche.phrase}</p>
          </>
        ) : null}
      </div>
      {enCours && couche ? <p className="couche-note">{t[couche.fidelite]}. {t.source} : {couche.sources.map((s) => s.texte).join(' ; ')}</p> : null}
      {enCours && attente ? <p className="couche-note">{t.charge}</p> : null}
      <div className="rang">
        {enCours ? null : <button type="button" className="principal" onClick={surEntrer}>{t.entrer}</button>}
        {enCours && suivante ? <button type="button" className="principal" ref={avancer} onClick={suivante.avancer}>{suivante.derniere ? t.visiter : t.suivante}</button> : null}
        {enCours && suivante?.derniere ? null : <button type="button" ref={passer} onClick={surPasser}>{t.passer}</button>}
      </div>
    </section>
  );
}

'use client';
// La tension du neurone, dessinée au fil du temps. Le dessin est refait à chaque entrée, puis découvert de gauche à droite sans passer par React.
import { useEffect, useRef, type ReactNode } from 'react';
import { abscisse, DUREE_MS, NIVEAU_REPOS, pointe, tracer, type Reponse, type Serie } from '@neuromiwa/scenes/essai';
import type { Textes } from './textes';
import { horloge } from './useEssai';

interface Proprietes { readonly serie: Serie; readonly reponse: Reponse; readonly textes: Textes['essai']; readonly ralenti: string | undefined }

export function Courbe({ serie, reponse, textes, ralenti }: Proprietes): ReactNode {
  const vue = useRef<SVGRectElement>(null);
  const point = useRef<SVGPathElement>(null);
  useEffect(() => {
    let image = 0;
    const suivre = (): void => {
      const instant = horloge() - serie.debut;
      const { x, y } = pointe(reponse, instant);
      vue.current?.setAttribute('width', x.toFixed(2));
      point.current?.setAttribute('d', `M${x.toFixed(2)} ${y.toFixed(2)}h.001`); // un trait presque nul, au bout rond : un point qui ne s'étire pas avec le dessin
      if (instant < DUREE_MS) image = requestAnimationFrame(suivre);
    };
    suivre();
    return () => { cancelAnimationFrame(image); };
  }, [serie, reponse]);
  return (
    <figure className="courbe">
      <figcaption>{textes.titre}</figcaption>
      <div className="courbe-cadre" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <clipPath id="courbe-vue"><rect ref={vue} width="0" height="100" /></clipPath>
          <path className="courbe-repos" d={`M0 ${NIVEAU_REPOS}H100`} />
          <path className="courbe-duree" d={`M${100 - abscisse(1)} 6H100`} />
          <g clipPath="url(#courbe-vue)">
            <path className="courbe-trait" d={tracer(reponse)} />
          </g>
          <path ref={point} className="courbe-point" />
        </svg>
        <span className="courbe-nom duree">{textes.duree}</span>
        <span className="courbe-nom repos">{textes.repos}</span>
      </div>
      <div className="courbe-entrees" aria-hidden="true">
        <svg viewBox="0 0 100 10" preserveAspectRatio="none">
          <g clipPath="url(#courbe-vue)">{reponse.arrivees.map((a, i) => <path key={i} className="courbe-entree" d={`M${abscisse(a)} 0V10`} />)}</g>
        </svg>
        <span className="courbe-nom">{textes.entrees}</span>
      </div>
      <p>{ralenti ? `${ralenti}. ` : null}{textes.note}</p>
    </figure>
  );
}

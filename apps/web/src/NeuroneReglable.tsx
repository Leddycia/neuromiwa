'use client';
// Un neurone que l'on règle : un essai à choisir ou quatre curseurs, et la courbe de sa tension qui répond.
import { useDeferredValue, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { abscisseDe, BORNES, constater, DEPART, ESSAIS, essaiDe, GRADUATIONS, hauteurDe, lireA, MESURE, REGLAGES, tracerMesure, type Cle, type Essai, type Reglage } from '@neuromiwa/scenes/reglable';
import { Choix } from '@neuromiwa/ui';
import { CourbeALire } from './CourbeALire';
import { remplir } from './navigation';
import { nombre, relatif } from './nombre';
import { useCalme } from './preferences';
import type { Textes } from './textes';

interface Proprietes { readonly langue: Langue; readonly textes: Textes['reglable'] }
const LISTE_DES_ESSAIS = Object.keys(ESSAIS) as Essai[];

export function NeuroneReglable({ langue, textes }: Proprietes): ReactNode {
  const [reglage, regler] = useState<Reglage>(DEPART);
  const [lecture, relancer] = useState(0); // un essai choisi se dessine de gauche à droite
  const [part, viser] = useState<number | null>(null);
  const dessin = useRef<HTMLDivElement>(null);
  const titre = useId();
  const calme = useCalme();
  const calcule = useDeferredValue(reglage); // le curseur suit le doigt, même si le calcul prend un peu de temps
  const { releve, constat, sommet, intervalle } = useMemo(() => constater(calcule), [calcule]);
  const trace = useMemo(() => tracerMesure(releve), [releve]);
  const lu = part === null ? null : lireA(releve, part);
  const choisir = (essai: Essai | ''): void => {
    if (!essai) return;
    regler(ESSAIS[essai]);
    relancer((n) => n + 1);
    if (document.activeElement?.matches(':focus-visible')) return; // au clavier, l'essai choisi reste à l'écran
    dessin.current?.scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' }); // sur téléphone, la courbe est plus bas
  };
  const phrase = lu ? remplir(textes.lecture, { t: nombre(langue, lu.ms), v: relatif(langue, Math.round(lu.mv), 0) }) : textes.lire;
  const ecrire = (cle: Cle): string => remplir(textes.unites[cle], { v: nombre(langue, reglage[cle]) });
  const [debut, fin, force] = [abscisseDe(MESURE.debut), abscisseDe(MESURE.debut + calcule.duree), 100 * (1 - calcule.courant / BORNES.courant.max)];
  return (
    <section className="reglable" data-calme={calme} aria-labelledby={titre}>
      <p className="reglable-consigne">{textes.consigne}</p>
      <Choix<Essai | ''> nom="essai" legende={textes.essai} valeur={essaiDe(reglage) ?? ''} options={LISTE_DES_ESSAIS.map((valeur) => ({ valeur, texte: textes.essais[valeur] }))} surChanger={choisir} />
      <p className="reglable-constat" aria-live="polite">
        <b>{remplir(textes.constats[constat], { n: nombre(langue, releve.impulsions.length), i: nombre(langue, Math.round(intervalle ?? 0)) })}</b>{' '}
        <span>{remplir(textes.sommet, { v: relatif(langue, Math.round(sommet), 0) })}</span>
      </p>
      <h2 id={titre}>{textes.titre}</h2>
      <p className="reglable-lecture" aria-hidden="true">{phrase}</p>
      <CourbeALire ref={dessin} trace={trace} lecture={lecture} graduations={GRADUATIONS.mv.map((mv) => ({ texte: relatif(langue, mv, 0), hauteur: hauteurDe(mv) }))}
        repere={lu ? { x: abscisseDe(lu.ms), y: hauteurDe(lu.mv) } : null} crans={MESURE.fin} nom={textes.curseur} phrase={phrase} surViser={viser}>
        <p aria-hidden="true">{textes.envoye}</p>
        <div className="reglable-courant" aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="courant" d={`M0 100H${debut}V${force}H${fin}V100H100`} /></svg>
          <svg>{GRADUATIONS.ms.map((ms) => <text key={ms} x={`${abscisseDe(ms)}%`} y="100%" dy="18" textAnchor={ms === MESURE.fin ? 'end' : 'middle'}>{ms === MESURE.fin ? `${nombre(langue, ms)}\u00a0ms` : nombre(langue, ms)}</text>)}</svg>
        </div>
      </CourbeALire>
      <div className="reglable-curseurs">
        {REGLAGES.map((cle) => (
          <label key={cle}>
            <span>{textes.noms[cle]} <b>{ecrire(cle)}</b></span>
            <input type="range" min={BORNES[cle].min} max={BORNES[cle].max} step={BORNES[cle].pas} value={reglage[cle]} aria-label={textes.noms[cle]} aria-valuetext={ecrire(cle)}
              onChange={(e) => { regler({ ...reglage, [cle]: Number(e.target.value) }); }} />
          </label>
        ))}
      </div>
    </section>
  );
}

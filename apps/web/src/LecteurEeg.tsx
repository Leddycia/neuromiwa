'use client';
// Un véritable EEG : deux enregistrements, cinq bandes d'ondes à isoler, et la force de chacune.
import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { abscisseDe, BANDES, DERNIER_DEBUT_S, ETATS, FENETRE_S, FILTRES, FORCE_MAX, FORCES, GRADUATIONS, hauteurDe, lireA, montrer, NOMS, plusForte, tracer, type Etat, type Filtre, type Nom } from '@neuromiwa/scenes/eeg';
import { Choix } from '@neuromiwa/ui';
import { CourbeALire } from './CourbeALire';
import { remplir } from './navigation';
import { nombre, relatif } from './nombre';
import { useCalme } from './preferences';
import type { Textes } from './textes';

interface Proprietes { readonly langue: Langue; readonly textes: Textes['eeg'] }

export function LecteurEeg({ langue, textes }: Proprietes): ReactNode {
  const [etat, prendre] = useState<Etat>('fermes');
  const [filtre, filtrer] = useState<Filtre>('toutes');
  const [debut, avancer] = useState(0); // en secondes
  const [lecture, relancer] = useState(0); // un nouveau choix se dessine de gauche à droite
  const [part, viser] = useState<number | null>(null);
  const dessin = useRef<HTMLDivElement>(null);
  const titre = useId();
  const calme = useCalme();
  const signal = useMemo(() => montrer(etat, filtre), [etat, filtre]);
  const trace = useMemo(() => tracer(signal, debut), [signal, debut]);
  const lu = part === null ? null : lireA(signal, debut, part);
  const choisir = (changer: () => void): void => {
    changer();
    relancer((n) => n + 1);
    if (document.activeElement?.matches(':focus-visible')) return; // au clavier, le choix en cours reste à l'écran
    dessin.current?.scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' });
  };
  const microvolts = (v: number): string => nombre(langue, v, 1);
  const bornes = (nom: Nom): { readonly a: string; readonly b: string } => ({ a: nombre(langue, BANDES[nom].bas), b: nombre(langue, BANDES[nom].haut) });
  const phrase = lu ? remplir(textes.lecture, { t: nombre(langue, lu.s, 1), v: relatif(langue, Math.round(lu.uv), 0) }) : textes.lire;
  const passage = remplir(textes.passage, { a: nombre(langue, debut), b: nombre(langue, debut + FENETRE_S) });
  const forte = plusForte(etat);
  const constat = filtre === 'toutes'
    ? remplir(textes.constats.toutes, { etat: textes.etats[etat], nom: textes.filtres[forte], v: microvolts(FORCES[etat][forte]) })
    : remplir(textes.constats.une, { nom: textes.filtres[filtre], ...bornes(filtre), f: microvolts(FORCES.fermes[filtre]), o: microvolts(FORCES.ouverts[filtre]) });
  return (
    <section className="reglable eeg" data-calme={calme} aria-labelledby={titre}>
      <p className="reglable-consigne">{textes.consigne}</p>
      <Choix<Etat> nom="etat" legende={textes.etat} valeur={etat} options={ETATS.map((valeur) => ({ valeur, texte: textes.etats[valeur] }))} surChanger={(e) => { choisir(() => { prendre(e); }); }} />
      <Choix<Filtre> nom="filtre" legende={textes.filtre} valeur={filtre} options={FILTRES.map((valeur) => ({ valeur, texte: textes.filtres[valeur] }))} surChanger={(f) => { choisir(() => { filtrer(f); }); }} />
      <p className="reglable-constat" aria-live="polite"><b>{constat}</b></p>
      <h2 id={titre}>{textes.titre}</h2>
      <p className="reglable-lecture" aria-hidden="true">{phrase}</p>
      <CourbeALire ref={dessin} trace={trace} lecture={lecture} graduations={GRADUATIONS.uv.map((uv) => ({ texte: relatif(langue, uv, 0), hauteur: hauteurDe(uv) }))}
        repere={lu ? { x: abscisseDe(lu.s - debut), y: hauteurDe(lu.uv) } : null} crans={FENETRE_S * 10} nom={textes.curseur} phrase={phrase} surViser={viser}>
        <svg className="eeg-temps" aria-hidden="true">{GRADUATIONS.s.map((s) => (
          <text key={s} x={`${abscisseDe(s)}%`} y="18" textAnchor={s === FENETRE_S ? 'end' : 'middle'}>{nombre(langue, debut + s)}{s === FENETRE_S ? '\u00a0s' : ''}</text>
        ))}</svg>
      </CourbeALire>
      <div className="reglable-curseurs">
        <label>
          <span>{textes.moment} <b>{passage}</b></span>
          <input type="range" min={0} max={DERNIER_DEBUT_S} step={1} value={debut} aria-label={textes.moment} aria-valuetext={passage} onChange={(e) => { avancer(Number(e.target.value)); }} />
        </label>
      </div>
      <h2>{textes.forces}</h2>
      <p className="eeg-legende" aria-hidden="true">{ETATS.map((e) => <span key={e} data-etat={e}>{textes.etats[e]}</span>)}</p>
      <ul className="eeg-forces">
        {NOMS.map((nom) => (
          <li key={nom} data-choisi={nom === filtre}>
            <p><b>{textes.filtres[nom]}</b> <span>{remplir(textes.bande, bornes(nom))}</span></p>
            {ETATS.map((e) => (
              <p key={e} className="eeg-barre" data-etat={e}>
                <span className="lu-seulement">{textes.etats[e]}{textes.deuxPoints}</span>
                <svg aria-hidden="true"><rect width={`${(100 * FORCES[e][nom]) / FORCE_MAX}%`} height="100%" rx="3" /></svg>
                {microvolts(FORCES[e][nom])}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

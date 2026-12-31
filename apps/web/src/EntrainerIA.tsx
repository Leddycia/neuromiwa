'use client';
// Une IA d'un seul neurone apprend à reconnaître une mangue mûre : ses exemples, son erreur qui baisse, ses poids corrigés, et la mangue qu'on lui montre.
import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { abscisseDe, ajouter, compterJustes, CORRECTIONS, DEPART, echelleDe, ecrireErreurs, entrainer, etapeA, EXEMPLES, hauteurDe, JEUX, MAX_EXEMPLES, NOUVELLES, pencher, type Jeu, type Mangue, type Place } from '@neuromiwa/scenes/mangues';
import { Choix } from '@neuromiwa/ui';
import { CourbeALire } from './CourbeALire';
import { remplir } from './navigation';
import { ecrireSomme, nombre, relatif } from './nombre';
import { PlanMangues } from './PlanMangues';
import { useCalme } from './preferences';
import type { Textes } from './textes';
import { useAvancee } from './useAvancee';

interface Proprietes { readonly langue: Langue; readonly textes: Textes['entrainer'] }
const REPERES = [0, 50, 100, 150, 200] as const; // sous la courbe de l'erreur
const CURSEURS = ['couleur', 'souplesse'] as const;

export function EntrainerIA({ langue, textes }: Proprietes): ReactNode {
  const [jeu, choisir] = useState<Jeu | ''>('justes'); // vide : le visiteur a ajouté ses propres exemples
  const [mangues, donner] = useState<readonly Mangue[]>(EXEMPLES.justes);
  const [place, placer] = useState<Place>({ couleur: 0.5, souplesse: 0.7 });
  const [visee, viser] = useState<number | null>(null); // la correction revue sur la courbe, de 0 à 1
  const vues = useRef<HTMLDivElement>(null);
  const titres = { plan: useId(), essai: useId() };
  const calme = useCalme();
  const [avancee, relancer] = useAvancee(CORRECTIONS, calme);
  const etapes = useMemo(() => entrainer(mangues), [mangues]);
  const correction = visee === null ? avancee : Math.round(CORRECTIONS * Math.min(Math.max(visee, 0), 1));
  const enRoute = visee === null && avancee < CORRECTIONS;
  const { neurone, erreur } = etapeA(etapes, correction);
  const { max, reperes } = echelleDe(etapes);

  const lancer = (exemples: readonly Mangue[], choisi: Jeu | ''): void => {
    donner(exemples);
    choisir(choisi);
    viser(null);
    relancer();
    if (document.activeElement?.matches(':focus-visible')) return; // au clavier, le choix en cours reste à l'écran
    vues.current?.scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' });
  };
  const n = (valeur: number): string => nombre(langue, valeur);
  const quand = correction === 0 ? textes.quand.avant : remplir(correction === 1 ? textes.quand.une : textes.quand.plusieurs, { n: n(correction) });
  const total = n(mangues.length);
  const constat = remplir(textes.constat, { quand, justes: n(compterJustes(neurone, mangues)), total, nouvelles: n(compterJustes(neurone, NOUVELLES)) });
  const plusLong = remplir(textes.constat, { quand: remplir(textes.quand.plusieurs, { n: n(CORRECTIONS) }), justes: total, total, nouvelles: n(NOUVELLES.length) }); // la phrase la plus longue
  const lecon = textes.lecons[jeu || 'siens'];
  const phrase = remplir(textes.lecture, { n: n(correction), v: nombre(langue, erreur, 2) });
  const reponse = pencher(neurone, place);
  const pleine = mangues.length >= MAX_EXEMPLES;
  const ajouterComme = (mure: boolean): void => { if (!pleine) lancer(ajouter(mangues, { ...place, mure }), ''); };
  const lignes = [[textes.poids.couleur, DEPART.poids[0], neurone.poids[0]], [textes.poids.souplesse, DEPART.poids[1], neurone.poids[1]], [textes.poids.biais, DEPART.biais, neurone.biais]] as const;
  return (
    <section className="reglable entrainer" data-calme={calme} aria-labelledby={titres.plan}>
      <p className="reglable-consigne">{textes.consigne}</p>
      <Choix<Jeu | ''> nom="jeu" legende={textes.jeu} valeur={jeu} options={JEUX.map((valeur) => ({ valeur, texte: textes.jeux[valeur] }))} surChanger={(j) => { if (j) lancer(EXEMPLES[j], j); }} />
      <p className="reglable-constat" data-en-route={enRoute} aria-hidden="true"><b data-place={plusLong}><i>{constat}</i></b> <span data-attente={correction < CORRECTIONS}>{lecon}</span></p>
      <p className="lu-seulement" role="status">{enRoute ? '' : `${constat} ${correction < CORRECTIONS ? '' : lecon}`}</p>{/* le lecteur d'écran n'entend que le résultat, pas chaque correction */}
      <button type="button" className="principal entrainer-lancer" onClick={() => { lancer(mangues, jeu); }}>{textes.lancer}</button>
      <div ref={vues} className="entrainer-vues">
        <div>
          <h2 id={titres.plan}>{textes.plan}</h2>
          <p className="entrainer-legende"><span data-marque="mure">{textes.marques.mure}</span><span data-marque="verte">{textes.marques.verte}</span><span data-marque="mienne">{textes.marques.mienne}</span></p>
          <PlanMangues textes={textes} neurone={neurone} mangues={mangues} place={place} surPlacer={placer}
            description={remplir(textes.description, { total, mures: n(mangues.filter((m) => m.mure).length) })} />
        </div>
        <div>
          <h2>{textes.erreur}</h2>
          <p className="reglable-lecture" aria-hidden="true">{visee === null && !enRoute ? textes.lire : phrase}</p>
          <CourbeALire trace={ecrireErreurs(enRoute ? etapes.slice(0, correction + 1) : etapes)} lecture={0} graduations={reperes.map((v) => ({ texte: nombre(langue, v, 1), hauteur: hauteurDe(v, max) }))}
            repere={{ x: abscisseDe(correction), y: hauteurDe(erreur, max) }} crans={CORRECTIONS} nom={textes.curseur} phrase={phrase} surViser={viser}>
            <svg className="eeg-temps" aria-hidden="true">{REPERES.map((c) => <text key={c} x={`${abscisseDe(c)}%`} y="18" textAnchor={c === CORRECTIONS ? 'end' : 'middle'}>{n(c)}</text>)}</svg>
          </CourbeALire>
        </div>
      </div>
      <table className="entrainer-poids">
        <caption>{textes.poids.titre}</caption>
        <thead><tr><th scope="col">{textes.poids.nombre}</th><th scope="col">{textes.poids.depart}</th><th scope="col">{textes.poids.maintenant}</th></tr></thead>
        <tbody>{lignes.map(([nom, depart = 0, maintenant = 0]) => <tr key={nom}><th scope="row">{nom}</th><td>{relatif(langue, depart, 2)}</td><td>{relatif(langue, maintenant, 2)}</td></tr>)}</tbody>
      </table>
      <div className="entrainer-essai" role="group" aria-labelledby={titres.essai}>
        <h2 id={titres.essai}>{textes.essai}</h2>
        <p>{textes.montrer}</p>
        <div className="reglable-curseurs">
          {CURSEURS.map((cle) => (
            <label key={cle}>
              <span>{textes.curseurs[cle]} <b>{nombre(langue, place[cle], 2)}</b></span>
              <input type="range" min={0} max={1} step={0.01} value={place[cle]} aria-label={textes.curseurs[cle]} aria-valuetext={nombre(langue, place[cle], 2)} onChange={(e) => { placer({ ...place, [cle]: Number(e.target.value) }); }} />
            </label>
          ))}
        </div>
        <p className="entrainer-reponse" aria-live={enRoute ? 'off' : 'polite'}><b>{remplir(textes.reponse, { r: reponse.mure ? textes.marques.mure : textes.marques.verte, v: n(Math.floor(100 * reponse.part)) })}</b></p>
        <p className="entrainer-calcul">{ecrireSomme(langue, neurone, [place.couleur, place.souplesse], reponse.somme)}</p>
        <div className="entrainer-boutons">
          <button type="button" aria-disabled={pleine} onClick={() => { ajouterComme(true); }}>{textes.ajouter.mure}</button>
          <button type="button" aria-disabled={pleine} onClick={() => { ajouterComme(false); }}>{textes.ajouter.verte}</button>
        </div>
        <p role="status">{pleine ? remplir(textes.plein, { n: n(MAX_EXEMPLES) }) : ''}</p>
      </div>
    </section>
  );
}

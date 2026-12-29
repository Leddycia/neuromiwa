'use client';
// Le quiz : une question à la fois. Le même dans la visite et sur sa page.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Question } from '@neuromiwa/content';
import type { Langue } from '@neuromiwa/content/langues';
import { ECHELLES, remplir } from './navigation';
import { changer, useCalme, usePreferences } from './preferences';
import { adresseReponse, compter, manquante, questionsDe, vueSuivante } from './etapesQuiz';
import { suivreIci } from './suivreIci';
import type { Textes } from './textes';
import type { Navigation } from './textes/navigation';

export interface ProprietesQuiz {
  readonly langue: Langue;
  readonly questions: readonly Question[];
  readonly textes: Textes['quiz'];
  readonly nav: Navigation;
  readonly depart: string; // la vue des premières questions
  readonly Titre?: 'h2' | 'h3';
  readonly surVoir?: (q: Question) => void; // absent : le lien ouvre la page de la visite
}

export function Quiz({ langue, questions, textes, nav, depart, Titre = 'h2', surVoir }: ProprietesQuiz): ReactNode {
  const { quiz: reussies } = usePreferences();
  const [vue, setVue] = useState(questions.some((q) => q.scene === depart) ? depart : ECHELLES[0]);
  const [rang, setRang] = useState<number | null>(null); // null : la première question sans bonne réponse
  const [reponse, setReponse] = useState<number | null>(null);
  const titre = useRef<HTMLHeadingElement>(null);
  const suite = useRef<HTMLDivElement>(null);
  const calme = useCalme();
  const avance = useRef(false);
  const siennes = questionsDe(questions, vue);
  const actuel = rang ?? manquante(siennes, reussies);
  const question = siennes[actuel];
  useEffect(() => { // le bouton pressé a disparu : le clavier et la lecture d'écran arrivent sur la nouvelle question
    if (avance.current) titre.current?.focus();
    avance.current = false;
  }, [vue, actuel, reponse]);
  useEffect(() => { // l'explication paraît sous les réponses : on la fait venir à l'écran
    if (reponse !== null) suite.current?.scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' });
  }, [calme, reponse]);
  if (!question) return null;

  const aller = (nouvelle: string, vers: number | null): void => { setVue(nouvelle); setRang(vers); setReponse(null); };
  const continuer = (nouvelle: string, vers: number | null): void => { avance.current = true; aller(nouvelle, vers); };
  const repondre = (choix: number): void => {
    if (reponse !== null) return;
    setRang(actuel);
    setReponse(choix);
    if (choix === question.juste && !reussies.includes(question.id)) changer({ quiz: [...reussies, question.id] });
  };
  const recommencer = (): void => { changer({ quiz: [] }); continuer(ECHELLES[0], 0); };
  const progres = (liste: readonly Question[], phrase: string): string => remplir(phrase, { n: compter(liste, reussies), total: liste.length });
  const repondu = reponse !== null;
  const resteIci = actuel + 1 < siennes.length;
  const apres = resteIci ? null : vueSuivante(questions, ECHELLES, vue, reussies);
  return (
    <div className="quiz">
      <div className="quiz-vues" role="group" aria-label={textes.vues}>
        {ECHELLES.map((v) => (
          <button key={v} type="button" aria-pressed={v === vue} onClick={() => { aller(v, null); }}>
            {nav.echelles[v]} <span className="quiz-compte" aria-hidden="true">{compter(questionsDe(questions, v), reussies)}/{questionsDe(questions, v).length}</span>
            <span className="lu-seulement">{progres(questionsDe(questions, v), textes.progres)}</span>
          </button>
        ))}
      </div>
      <p className="quiz-rang">{remplir(textes.question, { n: actuel + 1, total: siennes.length })}</p>
      <Titre ref={titre} tabIndex={-1}>{question.question}</Titre>
      <ul className="quiz-choix">
        {question.choix.map((c, i) => {
          const etat = !repondu ? undefined : i === question.juste ? 'juste' : i === reponse ? 'faux' : 'autre';
          return (
            <li key={c}>
              <button type="button" data-etat={etat} aria-disabled={repondu} onClick={() => { repondre(i); }}>{c}</button>
            </li>
          );
        })}
      </ul>
      <div role="status" className="quiz-reponse">
        {repondu ? <p><b>{reponse === question.juste ? textes.juste : remplir(textes.faux, { reponse: question.choix[question.juste] ?? '' })}</b> {question.explication}</p> : null}
        {repondu && !resteIci && !apres ? <p><b>{textes.fini}</b></p> : null}
      </div>
      {repondu ? (
        <div className="quiz-suite" ref={suite}>
          {resteIci ? <button type="button" className="principal" onClick={() => { continuer(vue, actuel + 1); }}>{textes.suivante}</button>
            : apres ? <button type="button" className="principal" onClick={() => { continuer(apres, null); }}>{apres === vue ? textes.reprendre : remplir(textes.vueSuivante, { vue: nav.echelles[apres] ?? apres })}</button>
            : <button type="button" className="principal" onClick={recommencer}>{textes.recommencer}</button>}
          <a className="bouton" href={adresseReponse(langue, question)} onClick={surVoir ? suivreIci(() => { surVoir(question); }) : undefined}>{textes.voir}</a>
        </div>
      ) : null}
      <p className="quiz-total">{progres(questions, textes.total)}</p>
    </div>
  );
}

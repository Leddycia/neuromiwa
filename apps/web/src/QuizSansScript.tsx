import type { ReactNode } from 'react';
import { ECHELLES } from './navigation';
import type { ProprietesQuiz } from './Quiz';
import { adresseReponse, questionsDe } from './etapesQuiz';

// Sans script : toutes les questions, chacune avec sa réponse à déplier.
export function QuizSansScript({ langue, questions, textes, nav }: Pick<ProprietesQuiz, 'langue' | 'questions' | 'textes' | 'nav'>): ReactNode {
  return ECHELLES.map((v) => (
    <section key={v}>
      <h2>{nav.echelles[v]}</h2>
      {questionsDe(questions, v).map((q) => (
        <div key={q.id}>
          <h3>{q.question}</h3>
          <ul>{q.choix.map((c) => <li key={c}>{c}</li>)}</ul>
          <details>
            <summary>{textes.montrer}</summary>
            <p><b>{q.choix[q.juste]}</b></p>
            <p>{q.explication} <a href={adresseReponse(langue, q)}>{textes.voir}</a></p>
          </details>
        </div>
      ))}
    </section>
  ));
}

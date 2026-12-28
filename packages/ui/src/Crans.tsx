import type { ReactNode } from 'react';

export interface ProprietesCrans<T extends string> {
  readonly nom: string;
  readonly legende: string; // dite en entier au lecteur d'écran, et écrite quand la place le permet
  readonly court: string; // sur téléphone
  readonly valeur: T;
  readonly options: readonly { readonly valeur: T; readonly texte: string }[]; // de la plus petite à la plus grande
  readonly note?: string | undefined; // ce que ce réglage vaut du côté de la machine
  readonly surChanger: (valeur: T) => void;
}

// Un choix court qui tient sur la ligne des boutons. Sur téléphone, des barres de plus en plus hautes remplacent les mots.
export function Crans<T extends string>({ nom, legende, court, valeur, options, note, surChanger }: ProprietesCrans<T>): ReactNode {
  return (
    <fieldset className="crans">
      <legend className="lu-seulement">{legende}{note ? `. ${note}` : ''}</legend>
      <p className="crans-titre" aria-hidden="true"><span className="crans-long">{legende}</span><span className="crans-court">{court}</span>{note ? <span className="crans-note">{note}</span> : null}</p>
      <div className="crans-options">
        {options.map((o, i) => (
          <label key={o.valeur} title={o.texte}>
            <input className="lu-seulement" type="radio" aria-label={o.texte} name={nom} value={o.valeur} checked={o.valeur === valeur} onChange={() => { surChanger(o.valeur); }} />
            <span className="crans-texte">{o.texte}</span>
            <span className="crans-barres" aria-hidden="true">{options.map((b, j) => <i key={b.valeur} data-pleine={j <= i} />)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

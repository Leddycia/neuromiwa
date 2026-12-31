import { referencesPour } from '@neuromiwa/content';
import { Sources } from '@neuromiwa/ui';
import { Contenu, nomsDesBoutons } from '../../../src/Contenu';
import { pageInformation } from '../../../src/Information';
import { LecteurEeg } from '../../../src/LecteurEeg';
import { MODE } from '../../../src/reglages';
import { textesPour } from '../../../src/textes';
import { NAVIGATION } from '../../../src/textes/navigation';
import { PAGES } from '../../../src/textes/pages';

const ETUDES = ['S166', 'S167', 'S168', 'S169']; // l'enregistrement, les yeux fermés ou ouverts, les muscles, l'origine du signal

const { generateMetadata, Page } = pageInformation('eeg', (langue) => {
  const textes = textesPour(langue, MODE);
  return <>
    <LecteurEeg langue={langue} textes={textes.eeg} />
    <Contenu sections={PAGES[langue].eeg.suite} noms={nomsDesBoutons(textes, NAVIGATION[langue])} />
    <Sources titre={textes.carte.sources} sources={referencesPour(ETUDES)} />
  </>;
}, false);
export { generateMetadata };
export default Page;

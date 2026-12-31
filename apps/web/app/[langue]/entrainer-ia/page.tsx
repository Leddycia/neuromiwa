import { referencesPour } from '@neuromiwa/content';
import { Sources } from '@neuromiwa/ui';
import { Contenu, nomsDesBoutons } from '../../../src/Contenu';
import { EntrainerIA } from '../../../src/EntrainerIA';
import { pageInformation } from '../../../src/Information';
import { MODE } from '../../../src/reglages';
import { textesPour } from '../../../src/textes';
import { NAVIGATION } from '../../../src/textes/navigation';
import { PAGES } from '../../../src/textes/pages';

const OUVRAGES = ['S85', 'S10']; // le calcul de l'apprentissage, et la comparaison avec le cerveau

const { generateMetadata, Page } = pageInformation('entrainer-ia', (langue) => {
  const textes = textesPour(langue, MODE);
  return <>
    <EntrainerIA langue={langue} textes={textes.entrainer} />
    <Contenu sections={PAGES[langue]['entrainer-ia'].suite} noms={nomsDesBoutons(textes, NAVIGATION[langue])} />
    <Sources titre={textes.carte.sources} sources={referencesPour(OUVRAGES)} />
  </>;
}, false);
export { generateMetadata };
export default Page;

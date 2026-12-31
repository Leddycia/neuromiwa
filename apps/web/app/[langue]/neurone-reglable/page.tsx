import { referencesPour } from '@neuromiwa/content';
import { Sources } from '@neuromiwa/ui';
import { Contenu, nomsDesBoutons } from '../../../src/Contenu';
import { pageInformation } from '../../../src/Information';
import { NeuroneReglable } from '../../../src/NeuroneReglable';
import { MODE } from '../../../src/reglages';
import { textesPour } from '../../../src/textes';
import { NAVIGATION } from '../../../src/textes/navigation';
import { PAGES } from '../../../src/textes/pages';

const EQUATIONS = ['S108']; // Hodgkin et Huxley, 1952

const { generateMetadata, Page } = pageInformation('neurone-reglable', (langue) => {
  const textes = textesPour(langue, MODE);
  return <>
    <NeuroneReglable langue={langue} textes={textes.reglable} />
    <Contenu sections={PAGES[langue]['neurone-reglable'].suite} noms={nomsDesBoutons(textes, NAVIGATION[langue])} />
    <Sources titre={textes.carte.sources} sources={referencesPour(EQUATIONS)} />
  </>;
}, false);
export { generateMetadata };
export default Page;

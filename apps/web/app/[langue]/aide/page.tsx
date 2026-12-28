import { adresse } from '../../../src/adresses';
import { pageInformation } from '../../../src/Information';
import { NAVIGATION } from '../../../src/textes/navigation';
import { ANCRE_GUIDE } from '../../../src/ancreGuide';

const { generateMetadata, Page } = pageInformation('aide', (langue) => <p><a className="bouton principal" href={adresse(langue, 'cerveau') + ANCRE_GUIDE}>{NAVIGATION[langue].guide.suivre}</a></p>, false);
export { generateMetadata };
export default Page;

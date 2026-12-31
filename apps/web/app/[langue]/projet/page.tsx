import { pageInformation } from '../../../src/Information';
import { ListeDesSources } from '../../../src/ListeDesSources';

const { generateMetadata, Page } = pageInformation('projet', (langue) => <ListeDesSources langue={langue} />, false);
export { generateMetadata };
export default Page;

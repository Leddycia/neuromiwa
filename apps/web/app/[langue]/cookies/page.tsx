import { EffacerReglages } from '../../../src/EffacerReglages';
import { pageInformation } from '../../../src/Information';
import { NAVIGATION } from '../../../src/textes/navigation';

const { generateMetadata, Page } = pageInformation('cookies', (langue) => <EffacerReglages textes={NAVIGATION[langue].effacer} />);
export { generateMetadata };
export default Page;

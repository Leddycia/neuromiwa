import { pageInformation } from '../../../src/Information';
import { Plan } from '../../../src/Plan';

const { generateMetadata, Page } = pageInformation('plan', (langue) => <Plan langue={langue} />, false);
export { generateMetadata };
export default Page;

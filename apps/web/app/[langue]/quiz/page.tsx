import { quizPour } from '@neuromiwa/content';
import { pageInformation } from '../../../src/Information';
import { ECHELLES } from '../../../src/navigation';
import { Quiz } from '../../../src/Quiz';
import { QuizSansScript } from '../../../src/QuizSansScript';
import { MODE } from '../../../src/reglages';
import { textesPour } from '../../../src/textes';
import { NAVIGATION } from '../../../src/textes/navigation';

const { generateMetadata, Page } = pageInformation('quiz', (langue) => {
  const communes = { langue, questions: quizPour(langue, MODE), textes: textesPour(langue, MODE).quiz, nav: NAVIGATION[langue] };
  return <><Quiz {...communes} depart={ECHELLES[0]} /><noscript><QuizSansScript {...communes} /></noscript></>;
}, false);
export { generateMetadata };
export default Page;

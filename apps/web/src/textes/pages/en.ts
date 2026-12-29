import type { Pages } from './type';

const contact = { texte: 'contact page', lien: 'https://svarl.dev/contact.html' };

export const en: Pages = {
  quiz: {
    description: 'Fifteen questions about the brain and AI, three for each view, with an explanation for every answer.',
    sections: [{ lignes: ['Three questions for each view, from the brain to the molecules. Every answer is explained and can be found in the tour. Your correct answers are kept on this device only.'] }],
  },
  aide: {
    description: 'Move around in 3D, switch views, read the information and compare the brain with AI.',
    sections: [
      {
        titre: 'Turn and move closer',
        liste: [
          'Touch: drag to turn, spread two fingers to move closer. “{incliner}”, in “{menu}”, also moves the view when you tilt the phone.',
          'Mouse: hold the button and drag to turn, scroll the wheel to move closer.',
          'Keyboard: Tab moves from one button to the next, Enter activates it and Esc closes whatever is open. On the brain, “{angle}” shows the model from the front, the sides, the top, then the bottom.',
        ],
      },
      { titre: 'Go from the brain to the molecules', lignes: ['Five buttons, “{cerveau}”, “{cortex}”, “{neurone}”, “{synapse}” and “{canaux}”, stay with you throughout the tour. On the brain, “{entrer}” takes you inside. You can also zoom: all the way in, you dive to the next view; all the way out, you go back up.'] },
      { titre: 'Know where you are', lignes: ['The bar with the five views shows which one you are in. When a part is selected, the path at the top of the page, such as “{cerveau} › Left hippocampus”, takes you back to the whole view. The logo takes you to the home page, and your browser’s Back button works too.'] },
      { titre: 'Read the information', lignes: ['Tap or click a part of the model, or pick it by name from “{structures}”. On a phone, its information icon then opens its card.'] },
      { titre: 'Compare the brain with AI', lignes: ['“{miroir}” places an image of the AI next to the brain. Drag the handle to see more of one or the other. “{fermerMiroir}” brings back the brain alone.', 'In the “{neurone}” view, “{reglerIA}” opens an artificial neuron. Change its inputs and weights: the calculation and the result follow at once.'] },
      { titre: 'Test your knowledge', lignes: ['In “{menu}”, “{quiz}” asks three questions about each view. Your correct answers are counted and kept on this device. “{cookies}”, in the menu and at the bottom of the pages, lets you erase them.'] },
      { titre: 'If the 3D view is slow or does not appear', lignes: ['In “{menu}”, choose the “{legere}” display, or “{texte}” to read everything without 3D. You can also change the language and reduce animations there.'] },
    ],
  },
  plan: { description: 'Every page of Neuromiwa, from the whole brain to atoms.' },
  'mentions-legales': {
    description: 'Who publishes Neuromiwa, who hosts it and what you may do with its content.',
    sections: [
      { titre: 'Publisher', lignes: ['Neuromiwa is a personal project, created and published by Angie-Reyna Leddycia Saint-Vil, who is responsible for its content.'] },
      { titre: 'Host', lignes: [['Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, United States. Website: ', { texte: 'vercel.com', lien: 'https://vercel.com/' }, '.']] },
      {
        titre: 'Copyright',
        lignes: [
          ['You are free to visit the site and share its addresses. Any other use of the text, images, 3D models or code requires written permission: see the ', { texte: 'license', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/LICENSE' }, '.'],
          ['Scientific data and software from other sources keep their own licenses: see the ', { texte: 'list of credits', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/CREDITS.md' }, '.'],
        ],
      },
      { titre: 'Medical information', lignes: ['This site is for educational purposes. It does not provide medical advice and does not replace a consultation. For any health question, talk to a professional.'] },
      { titre: 'Contact', lignes: [['To ask a question, report an error or request permission, use the ', contact, '.']] },
    ],
  },
  confidentialite: {
    description: 'The data Neuromiwa does not ask for, what the host receives and your rights.',
    sections: [
      { lignes: ['Neuromiwa does not ask you for any personal data: no account, no form, no advertising, no audience measurement.'] },
      { titre: 'Data controller', lignes: ['Angie-Reyna Leddycia Saint-Vil, who publishes the site.'] },
      {
        titre: 'What the host receives',
        lignes: [
          'To display a page, your browser sends your IP address and technical information, such as the type of device, to Vercel, the host. This information is used to deliver pages and protect the service. The legal basis is the legitimate interest in running the site securely.',
          ['Vercel decides how long this information is kept, and it may be processed in the United States. The company states that it complies with the EU-U.S. Data Privacy Framework. Details are in ', { texte: 'its privacy policy', lien: 'https://vercel.com/legal/privacy-policy' }, '.'],
        ],
      },
      {
        titre: 'What stays on your device',
        lignes: [
          'Your settings and your correct quiz answers stay in your browser and are never sent to us. The “{cookies}” page, linked at the bottom of this page, describes them and lets you erase them.',
          'On a phone, if you turn on tilting, the device’s movements are used only to steer the view. They are neither recorded nor sent.',
        ],
      },
      { titre: 'Links to other sites', lignes: ['Scientific sources open on other sites, which have their own rules.'] },
      {
        titre: 'Your rights',
        lignes: [
          ['You may ask to see, correct or erase data about you, to restrict its use or to object to it, through the ', contact, '.'],
          ['You may also lodge a complaint with the data protection authority in your country. In France, this is the ', { texte: 'CNIL', lien: 'https://www.cnil.fr/fr/plaintes' }, '.'],
        ],
      },
    ],
  },
  cookies: {
    description: 'Neuromiwa uses no cookies. Here is what your browser keeps, and how to erase it.',
    sections: [
      { lignes: ['Neuromiwa uses no cookies. Your browser only keeps your settings and your correct quiz answers, in its local storage.'] },
      {
        titre: 'What is kept',
        liste: [
          'neuromiwa.preferences: your choice of display and animations, phone tilting, your correct quiz answers, and whether you have already seen the introduction and the guide.',
          'neuromiwa.langue: the language chosen in the menu.',
        ],
      },
      { titre: 'For how long', lignes: ['Until you erase them, here or in your browser. Some browsers erase them on their own after a period without a visit.'] },
      {
        titre: 'Why there is no banner',
        lignes: [['This information is used only to display the site the way you asked and to keep your place in the quiz. It cannot identify you or track you. Under the ', { texte: 'CNIL’s rules', lien: 'https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/faq' }, ' (in French), this use does not require consent.']],
      },
      { titre: 'Erase your settings', lignes: ['The site then returns to its original settings, and the quiz starts from zero. The introduction and the guide will be offered to you again.'] },
    ],
  },
  accessibilite: {
    description: 'What Neuromiwa does so that everyone can visit it, and its limits.',
    sections: [
      {
        titre: 'What is in place',
        liste: [
          'All the text can be read without 3D, using the “{texte}” display in the settings.',
          'Every button, list and setting works with a keyboard.',
          'Animations can be reduced in the settings. The site also follows the choice made on your device.',
          'Automated checks cover contrast, button names and the structure of the main pages, based on WCAG 2.2, level AA.',
        ],
      },
      { titre: 'What is still limited', lignes: ['Turning around the model and zooming require a mouse or a touch screen. With a keyboard, a button changes the viewing angle of the brain, but not of the other views.', 'The 3D scene is not described to screen readers: the same information is in the “{structures}” list. Automated checks do not replace a full audit, which has not been carried out.'] },
      { titre: 'Report a problem', lignes: [['Is something blocking you? Let us know through the ', contact, ', and mention the page and your device.']] },
    ],
  },
};

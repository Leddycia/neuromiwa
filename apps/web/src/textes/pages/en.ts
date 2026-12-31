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
      {
        titre: 'Move around inside the brain',
        liste: [
          'Touch: drag one finger to look around, spread two fingers to move forward, pinch them to move back. Drag two fingers together to move sideways, up or down.',
          'Mouse: hold the button and drag to look around, scroll the wheel to move forward or back. With the right button, or the Shift key, drag to move sideways.',
          'Keyboard: the up and down arrows move forward and back, the left and right arrows turn your view. With the Shift key, they move you sideways, up or down.',
          'The cortex stops you: keep moving against it to go to the “{cortex}” view. To see the whole brain again, move back until you are outside, or choose “{sortir}”.',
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
  'neurone-reglable': {
    description: 'Adjust the current and the channels of a neuron, and see at once whether it fires impulses, based on the Hodgkin and Huxley equations.',
    sections: [
      {
        lignes: [
          'A neuron responds to an electric current: if the current is strong enough and lasts long enough, an impulse fires.',
          'Its response depends on its channels, passages in the membrane that let sodium in or potassium out.',
        ],
      },
    ],
    suite: [
      {
        titre: 'What each setting changes',
        liste: [
          'Current strength: above a certain strength, an impulse fires. A stronger current brings the impulses closer together but makes them hardly any taller.',
          'Current duration: a short current triggers only one impulse. A long, strong enough current triggers several.',
          'Sodium channels: they let sodium in, and the voltage rises. If too many are missing, no impulse fires.',
          'Potassium channels: they let potassium out, and the voltage falls again. If too many are missing, impulses fire without a current.',
        ],
      },
      {
        titre: 'What this calculation represents',
        lignes: [
          'The calculation follows the equations published by Hodgkin and Huxley in 1952, based on the squid giant axon, here at 6.3 °C. A human neuron has other kinds of channels and works at about 37 °C: its values are different.',
          'The current strength is given in microamperes per square centimeter of membrane (µA/cm²). At 100%, all the channels work; at 50%, half of them do.',
          'This page explains a mechanism. It does not describe a disease or the effect of a drug.',
        ],
      },
      { titre: 'The same calculation in Python', lignes: [['The site does this calculation in TypeScript, the language of its pages. A ', { texte: 'second program, in Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/neurone/neurone.py' }, ', solves the same equations with another method. An automatic test compares the two on 14 settings: they give the same number of impulses, at the same times to within a tenth of a millisecond.']] },
    ],
  },
  'entrainer-ia': {
    description: 'Give examples to an AI: its error goes down, its weights change, and you see what it has learned, right or wrong.',
    sections: [
      {
        lignes: [
          'This AI is a single artificial neuron. It has to say whether a mango is ripe, based on its color and its softness.',
          'Nobody gives it the rule. It starts from examples, compares its answers with the correct answers, then corrects its numbers to make fewer mistakes.',
        ],
      },
    ],
    suite: [
      {
        titre: 'What the three tests show',
        liste: [
          'Twelve correct examples: the AI is right about 98 of 100 new mangoes, without ever having seen them.',
          'Two examples: it is right about these two mangoes, but about only 62 of 100 new mangoes. Getting its examples right is not enough.',
          'Twelve examples, four of them wrong: it is right about only 59 of 100 new mangoes. An AI depends on the examples it is given.',
        ],
      },
      {
        titre: 'What a correction does',
        liste: [
          'Answer: the AI multiplies the color and the softness by their weights, then adds a fixed number, the bias. A formula turns this sum into a percentage: above 50%, it answers “ripe”.',
          'Compare: for each example, it calculates the gap between its answer and the correct answer. The error sums up all these gaps in a single number.',
          'Correct: it changes each number slightly, in the direction that reduces the error. Then it starts again, up to 200 corrections.',
        ],
      },
      {
        titre: 'In a large AI and in the brain',
        lignes: [
          'A large AI brings together many artificial neurons, arranged in layers. The same principle corrects all their weights: the gap is calculated at the output, then passed from layer to layer back to the input. This calculation is called backpropagation.',
          'In the brain too, learning changes the strength of some connections. Does the brain do a similar calculation? This is still debated.',
        ],
      },
      {
        titre: 'What this calculation represents',
        lignes: [
          'The mangoes and the rule were made up for this test. Color and softness go from 0 to 1. A mango is ripe when its color, plus twice its softness, is above 1.5.',
          'A single neuron can separate the two groups only with a straight line. Several are needed to follow a curved boundary.',
          'Usually, the starting weights are drawn at random. Here, they are always the same, so that each test can be repeated.',
          'The percentage says how strongly the AI leans toward its answer. It does not guarantee that the answer is right.',
        ],
      },
      { titre: 'The same calculation in Python', lignes: [['The site does this calculation in TypeScript, the language of its pages. A ', { texte: 'second program, in Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/apprentissage/apprentissage.py' }, ', does it again separately. An automated test compares the two: they give the same weights, the same errors and the same number of correct answers.']] },
    ],
  },
  eeg: {
    description: 'Look at a real EEG, first with eyes closed, then with eyes open, and separate its slow and fast waves.',
    sections: [
      {
        lignes: [
          'An EEG, or electroencephalogram, measures the electrical voltage of the brain with sensors placed on the head.',
          'This recording is real. It comes from a 24-year-old person sitting at rest, first with eyes closed, then with eyes open.',
        ],
      },
    ],
    suite: [
      {
        titre: 'What this EEG shows',
        lignes: [
          'An EEG mixes slow waves and fast waves. The number of waves per second is counted in hertz (Hz): at 10 Hz, there are 10 waves per second. They are sorted into five bands, from delta, the slowest, to gamma, the fastest.',
          'The alpha waves change the most. In this person, they are about 5 times stronger with eyes closed (14.5 µV) than with eyes open (2.8 µV). A study of 28 students also finds weaker alpha waves when the eyes are open.',
          'The same study also finds weaker delta and theta waves with eyes open. Here, it is the opposite. Blinks and eye movements, which we did not remove, can add slow waves.',
        ],
      },
      {
        titre: 'How to read the curve',
        liste: [
          'The curve shows 4 seconds at a time. A microvolt (µV) is one millionth of a volt.',
          'The scale is the same for all the waves: an almost flat curve shows very weak waves.',
          'The strength of a band is calculated over 64 seconds. It is its root mean square, a kind of average height of the waves.',
          'With eyes closed, a large peak appears around the 49th second. It may come from a movement. We left it in.',
        ],
      },
      {
        titre: 'What an EEG does not tell',
        liste: [
          'An EEG mainly picks up the electrical currents of synapses, added together over a large number of neurons. It does not show a single neuron, and it does not read thoughts.',
          'The muscles of the head also produce a signal. Above 20 Hz, it can be stronger than the signal of the brain: read the gamma waves and part of the beta waves with caution.',
          'This page shows one person and one sensor. It cannot be used to make a diagnosis.',
        ],
      },
      {
        titre: 'Where this EEG comes from',
        lignes: [
          'It comes from a study in Dortmund, Germany, which published the EEG of 608 adults under the CC0 license, free to use. We took the first person on the list who is between 20 and 35 years old and has an uninterrupted recording, before seeing their EEG.',
          'The sensor shown, Oz, is at the back of the head. Its voltage is measured against another sensor, FCz, placed farther forward. The excerpt starts at the 60th second of each recording. We removed the very slow variations and reduced the number of measurements per second from 1,000 to 128.',
        ],
      },
      { titre: 'The same calculation in Python', lignes: [['The site separates the waves with a Fourier transform, a calculation that breaks a signal down into simple waves. A ', { texte: 'second program, in Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/eeg/eeg.py' }, ', prepares the excerpt and repeats this calculation. An automatic test compares the two: for each band, the difference is less than one thousandth of a microvolt.']] },
    ],
  },
  projet: {
    description: 'Why Neuromiwa exists, how the site is made, where its data comes from, what its limits are, and all of its sources.',
    sections: [
      {
        lignes: [
          'What do the brain and artificial intelligence (AI) really have in common? Neuromiwa starts from this question. The site shows a human brain, from the whole brain down to the atoms, and compares several stages with their counterparts in an AI.',
          'Each comparison gives a verdict, such as “Probably the same principle” or “Misleading similarity”, and cites its sources.',
        ],
      },
      {
        titre: 'Who makes Neuromiwa',
        lignes: [
          ['Neuromiwa is a personal project by Angie-Reyna Leddycia Saint-Vil, born from personal research and first steps into neurotechnology. It connects with two themes of ', { texte: 'the portfolio', lien: 'https://svarl.dev/index.html' }, ': modeling neuronal activity and studying perception in immersive environments.'],
          'Angie-Reyna Leddycia Saint-Vil defines the project, chooses the data, and decides what is published.',
          ['To ask a question or report an error, use the ', contact, '.'],
        ],
      },
      {
        titre: 'How a view is made',
        liste: [
          'Choose the data: it is public, its license allows us to use it (CC0 or CC BY), and its origin is recorded.',
          'Prepare the model: Python programs and Blender software turn the data into a 3D model light enough for a phone.',
          'Animate: the site displays this model with Three.js, a 3D tool for the web. The neuron’s impulses follow the equations published by Hodgkin and Huxley in 1952.',
          'Explain: every card exists in French, Haitian Creole, and English, and cites its sources.',
          'Check: automated tests verify the calculations, the texts, and the display. The calculations for the adjustable neuron and the EEG also exist in Python, and the two versions are compared.',
        ],
      },
      {
        titre: 'What is made for the project, and what comes from elsewhere',
        liste: [
          'Made for Neuromiwa: the 3D scenes, the program that calculates the neuron’s activity, the comparisons, the texts, and the site.',
          'Software from elsewhere: Next.js, React, Three.js, meshoptimizer, and Zod for the site; Blender, Python, and SynthSeg to prepare the models.',
          'Data from elsewhere: everything in the next list.',
        ],
      },
      {
        titre: 'Where the data comes from',
        liste: [
          'Brain: MRI of the brain of a 58-year-old woman, preserved after her death (Edlow et al., 2019).',
          'Fiber bundles and lobes: MRI of another person, in good health (Snoek et al., 2021).',
          'Major arteries: MRI of a third person (Di Noto et al., 2023).',
          'Cortex and synapse: a fragment of cortex from a person who had surgery for epilepsy, photographed with an electron microscope (Shapson-Coe et al., 2024).',
          'Neuron: a cell from the cortex of an adult woman, traced from a tissue slice (Molnár et al., 2016).',
          'Molecules: three human proteins from the Protein Data Bank, a public database (Pan et al., 2019; Mandala and MacKinnon, 2025; Wang et al., 2021).',
          'Chart of women and men: brain volumes from two studies, AOMIC ID1000 (Snoek et al., 2021) and the Dallas Lifespan Brain Study (Park et al., 2025).',
          'EEG: electrical activity of the brain of another person, healthy and at rest (Getzmann et al., 2024).',
          'Head in the introduction: a 3D body from the free software MakeHuman, reworked for the site.',
          ['Details of every file and its license are in the ', { texte: 'list of credits', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/CREDITS.md' }, '.'],
        ],
      },
      {
        titre: 'What has been checked',
        liste: [
          'The neuron calculation: in the squid giant axon, the long fiber studied in 1952, our program finds an impulse traveling at 18.7 meters per second. Hodgkin and Huxley had calculated 18.8.',
          'The comparisons: the site cannot be published if any of them lacks a verdict or a source.',
          'Smoothness: on a Galaxy A16 phone, every view averages at least 42 frames per second (measured on December 29, 2026, before the lobes and the “You are here” marker were added). When this phone is very hot, the synapse drops below 30.',
        ],
      },
      {
        titre: 'The limits',
        liste: [
          'The views do not all come from the same person. This is not a single brain followed from start to finish.',
          'The neuron’s equations come from squid, not from humans. The number of signals that triggers an impulse was chosen for the demonstration.',
          'The paths of the fibers are calculated. They are sometimes wrong, especially where bundles cross.',
          'The boundaries of the lobes are approximate, except between the frontal lobe and the parietal lobe.',
          'The signals, ions, vesicles, and colors are drawn, not measured. Each view states what is drawn.',
          'Most of the sources were read through their abstracts, a few in excerpts, and none in full.',
        ],
      },
      { titre: 'See the code', lignes: [['The code is public: you can read it on ', { texte: 'GitHub', lien: 'https://github.com/Leddycia/neuromiwa' }, ', but reusing it requires written permission.']] },
    ],
    sources: { titre: 'All sources', phrase: 'The articles, books, and courses consulted to prepare the site, sorted by topic.', themes: { cerveau: 'The brain', ia: 'AI', pont: 'The brain compared with AI' } },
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

import type { Pages } from './type';

const contact = { texte: 'paj kontak la', lien: 'https://svarl.dev/ht/contact.html' };

export const ht: Pages = {
  quiz: {
    description: 'Kenz kesyon sou sèvo a ak IA, twa pou chak vi, ak yon esplikasyon pou chak repons.',
    sections: [{ lignes: ['Twa kesyon pou chak vi, depi sèvo a rive nan molekil yo. Chak repons gen yon esplikasyon, epi ou ka jwenn li nan vizit la. Bon repons ou yo rete sèlman sou aparèy sa a.'] }],
  },
  aide: {
    description: 'Deplase w nan 3D a, chanje vi, li enfòmasyon yo epi konpare sèvo a ak IA.',
    sections: [
      {
        titre: 'Vire epi pwoche',
        liste: [
          'Ak dwèt: glise dwèt ou pou w vire, ekate de dwèt pou w pwoche. « {incliner} », nan « {menu} », fè vi a bouje tou lè ou panche telefòn nan.',
          'Ak sourit: peze bouton an epi glise pou w vire, sèvi ak woulèt la pou w pwoche.',
          'Ak klavye: touch Tab la pase soti nan yon bouton ale nan yon lòt, Enter aktive l, epi Esc fèmen sa ki louvri. Sou sèvo a, « {angle} » montre modèl la devan, sou kote, anwo, epi anba.',
        ],
      },
      {
        titre: 'Deplase anndan sèvo a',
        liste: [
          'Ak dwèt: glise yon dwèt pou w gade toutotou w, ekate de dwèt pou w avanse, rapwoche yo pou w fè bak. Glise de dwèt ansanm pou w ale sou kote, anwo oswa anba.',
          'Ak sourit: peze bouton an epi glise pou w gade toutotou w, vire woulèt la pou w avanse oswa fè bak. Ak bouton dwat la, oswa touch Shift la, glise pou w ale sou kote.',
          'Ak klavye: flèch anwo ak anba yo fè w avanse epi fè bak, flèch goch ak dwat yo vire vi a. Ak touch Shift la, yo deplase w sou kote, anwo oswa anba.',
          'Kòtèks la kanpe w: kontinye avanse sou li pou w pase nan vi « {cortex} ». Pou w wè tout sèvo a ankò, fè bak jiskaske w soti, oswa chwazi « {sortir} ».',
        ],
      },
      { titre: 'Pase soti nan sèvo a rive nan molekil yo', lignes: ['Senk bouton, « {cerveau} », « {cortex} », « {neurone} », « {synapse} » ak « {canaux} », la pandan tout vizit la. Sou sèvo a, « {entrer} » fè w pase anndan l. Ou ka zoume tou: lè w pi pre, ou plonje nan vi ki vin apre a; lè w pi lwen, ou remonte.'] },
      { titre: 'Konnen kote ou ye', lignes: ['Ba ki gen senk vi yo montre nan kilès ou ye. Lè ou chwazi yon pati, chemen ki anlè paj la, pa egzanp « {cerveau} › Ipokanp goch », mennen w tounen nan vi a. Logo a mennen w nan akèy la, epi bouton Retounen navigatè a mache tou.'] },
      { titre: 'Li enfòmasyon yo', lignes: ['Touche yon pati nan modèl la, oswa chwazi l dapre non li ak « {structures} ». Sou telefòn, ikòn enfòmasyon an louvri kat li apre sa.'] },
      { titre: 'Konpare sèvo a ak IA', lignes: ['« {miroir} » mete yon imaj IA a bò kote sèvo a. Glise manch lan pou w wè plis nan youn oswa nan lòt. « {fermerMiroir} » kite sèvo a poukont li.', 'Nan vi « {neurone} », « {reglerIA} » louvri yon newòn atifisyèl. Chanje antre li yo ak pwa li yo: kalkil la ak rezilta a swiv touswit.'] },
      { titre: 'Teste konesans ou', lignes: ['Nan « {menu} », « {quiz} » poze twa kesyon sou chak vi. Bon repons ou yo konte epi yo rete sou aparèy sa a. « {cookies} », nan meni an ak anba paj yo, pèmèt ou efase yo.'] },
      { titre: 'Si 3D a lan oswa li pa parèt', lignes: ['Nan « {menu} », chwazi afichaj « {legere} », oswa « {texte} » pou w li tout bagay san 3D. Ou ka chanje lang lan epi redui animasyon yo tou.'] },
    ],
  },
  'neurone-reglable': {
    description: 'Regle kouran an ak kanal yon newòn, epi wè touswit si li voye enpilsyon, dapre ekwasyon Hodgkin ak Huxley yo.',
    sections: [
      {
        lignes: [
          'Yon newòn reponn ak yon kouran elektrik: si kouran an ase fò epi li dire ase, yon enpilsyon pati.',
          'Repons li depann de kanal li yo, pasaj nan manbràn nan ki kite sodyòm antre oswa potasyòm soti.',
        ],
      },
    ],
    suite: [
      {
        titre: 'Sa chak reglaj chanje',
        liste: [
          'Fòs kouran an: apati yon sèten fòs, yon enpilsyon pati. Yon kouran ki pi fò rapwoche enpilsyon yo, men li prèske pa fè yo pi wo.',
          'Dire kouran an: yon kouran kout deklannche yon sèl enpilsyon. Yon kouran ki long epi ki ase fò deklannche plizyè.',
          'Kanal sodyòm: yo kite sodyòm antre, epi tansyon an monte. Si twòp ladan yo manke, okenn enpilsyon pa pati.',
          'Kanal potasyòm: yo kite potasyòm soti, epi tansyon an desann. Si twòp ladan yo manke, enpilsyon pati san kouran.',
        ],
      },
      {
        titre: 'Sa kalkil sa a reprezante',
        lignes: [
          'Kalkil la swiv ekwasyon Hodgkin ak Huxley te pibliye an 1952, ki soti nan aksòn jeyan kalma a, isit la a 6,3 °C. Yon newòn moun gen lòt kalite kanal epi li travay a anviwon 37 °C: valè li yo diferan.',
          'Fòs kouran an ekri an mikwoanpè pa santimèt kare manbràn (µA/cm²). A 100 %, tout kanal yo mache; a 50 %, mwatye.',
          'Paj sa a eksplike yon mekanis. Li pa dekri ni yon maladi ni efè yon medikaman.',
        ],
      },
      { titre: 'Menm kalkil la an Python', lignes: [['Sit la fè kalkil sa a an TypeScript, langaj paj li yo. Yon ', { texte: 'dezyèm pwogram, an Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/neurone/neurone.py' }, ', rezoud menm ekwasyon yo ak yon lòt metòd. Yon tès otomatik konpare toude sou 14 reglaj: yo bay menm kantite enpilsyon, nan menm moman yo, ak mwens pase yon dizyèm milisgond diferans.']] },
    ],
  },
  'entrainer-ia': {
    description: 'Bay yon IA egzanp: erè li bese, pwa li yo chanje, epi ou wè sa li aprann, kit li bon kit li pa bon.',
    sections: [
      {
        lignes: [
          'IA sa a se yon sèl newòn atifisyèl. Li dwe di si yon mango mi, dapre koulè li ak jan li mou.',
          'Pèsonn pa ba li règ la. Li pati ak egzanp, li konpare repons li yo ak bon repons yo, epi li korije chif li yo pou li fè mwens erè.',
        ],
      },
    ],
    suite: [
      {
        titre: 'Sa twa esè yo montre',
        liste: [
          'Douz egzanp ki bon: IA a bay bon repons pou 98 nouvo mango sou 100, san li pa t janm wè yo.',
          'De egzanp: li bay bon repons pou de mango sa yo, men sèlman pou 62 nouvo mango sou 100. Reyisi egzanp li yo pa ase.',
          'Douz egzanp, kat ladan yo pa bon: li bay bon repons pou 59 nouvo mango sou 100 sèlman. Yon IA depann de egzanp yo ba li.',
        ],
      },
      {
        titre: 'Sa yon koreksyon fè',
        liste: [
          'Reponn: IA a miltipliye koulè a ak jan mango a mou ak pwa yo, epi li ajoute yon chif fiks, biais a. Yon fòmil chanje sòm sa a an yon pousantaj: lè li depase 50 %, IA a reponn “mi”.',
          'Konpare: pou chak egzanp, li kalkile diferans ki genyen ant repons li ak bon repons la. Erè a rezime tout diferans sa yo nan yon sèl chif.',
          'Korije: li chanje chak chif yon ti kras, nan sans ki bese erè a. Apre sa li rekòmanse, jiska 200 koreksyon.',
        ],
      },
      {
        titre: 'Nan yon gwo IA ak nan sèvo a',
        lignes: [
          'Yon gwo IA rasanble anpil newòn atifisyèl, ranje an kouch. Menm prensip la korije tout pwa yo: yo kalkile diferans la nan sòti a, epi yo voye l kouch apre kouch jiska antre a. Kalkil sa a rele retwopwopagasyon.',
          'Nan sèvo a tou, aprann chanje fòs sèten koneksyon. Èske sèvo a fè yon kalkil ki sanble ak sa? Syantis yo toujou ap diskite sou sa.',
        ],
      },
      {
        titre: 'Sa kalkil sa a reprezante',
        lignes: [
          'Mango yo ak règ la envante pou esè sa a. Koulè a ak jan mango a mou soti nan 0 rive nan 1. Yon mango mi lè koulè li, plis de fwa jan li mou, depase 1,5.',
          'Yon sèl newòn ka separe de gwoup yo ak yon liy dwat sèlman. Fòk gen plizyè pou yo swiv yon limit ki koube.',
          'Dabitid, yo tire pwa ki nan kòmansman yo pa aza. Isit la, yo toujou menm, pou chak esè ka repete.',
          'Pousantaj la di nan ki pwen IA a panche sou repons li. Li pa garanti repons la bon.',
        ],
      },
      { titre: 'Menm kalkil la an Python', lignes: [['Sit la fè kalkil sa a an TypeScript, langaj paj li yo. Yon ', { texte: 'dezyèm pwogram, an Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/apprentissage/apprentissage.py' }, ', refè l bò kote pa l. Yon tès otomatik konpare toulede: yo bay menm pwa, menm erè ak menm kantite bon repons.']] },
    ],
  },
  eeg: {
    description: 'Gade yon vrè EEG, je fèmen epi je louvri, epi separe onn lant li yo ak onn rapid li yo.',
    sections: [
      {
        lignes: [
          'Yon EEG, oswa elektwoansefalogram, mezire tansyon elektrik sèvo a ak kaptè yo mete sou tèt la.',
          'Anrejistreman sa a reyèl. Li soti nan yon moun 24 an ki te chita ap repoze, je fèmen epi je louvri.',
        ],
      },
    ],
    suite: [
      {
        titre: 'Sa EEG sa a montre',
        lignes: [
          'Yon EEG melanje onn lant ak onn rapid. Nou konte kantite onn pa segonn an èts (Hz): a 10 Hz, gen 10 onn pa segonn. Yo ranje yo an senk gwoup, depi delta, ki pi lant, rive nan gama, ki pi rapid.',
          'Se onn alfa yo ki chanje plis. Lakay moun sa a, yo anviwon 5 fwa pi fò je fèmen (14,5 µV) pase je louvri (2,8 µV). Yon etid sou 28 etidyan jwenn tou onn alfa ki pi fèb lè je yo louvri.',
          'Menm etid la jwenn tou onn delta ak teta ki pi fèb je louvri. Isit la, se lekontrè. Lè moun nan bat je li oswa deplase je li, sa ka ajoute onn lant: nou pa retire yo.',
        ],
      },
      {
        titre: 'Kijan pou li koub la',
        liste: [
          'Koub la montre 4 segonn alafwa. Yon mikwovòl (µV) se yon milyonyèm vòl.',
          'Echèl la menm pou tout onn yo: yon koub ki prèske plat montre onn ki fèb anpil.',
          'Fòs yon gwoup onn kalkile sou 64 segonn. Se valè efikas li, yon kalite wotè mwayèn onn yo.',
          'Je fèmen, gen yon gwo pik ki parèt bò 49yèm segonn nan. Li ka soti nan yon mouvman. Nou kite l.',
        ],
      },
      {
        titre: 'Sa yon EEG pa di',
        liste: [
          'Yon EEG kapte sitou kouran elektrik sinaps yo, adisyone sou yon gwo kantite newòn. Li pa montre yon sèl newòn, epi li pa li panse moun.',
          'Misk tèt la pwodui yon siyal tou. Anwo 20 Hz, li ka depase siyal sèvo a: li onn gama yo ak yon pati nan onn beta yo ak prekosyon.',
          'Paj sa a montre yon sèl moun ak yon sèl kaptè. Li pa pèmèt fè yon dyagnostik.',
        ],
      },
      {
        titre: 'Kote EEG sa a soti',
        lignes: [
          'Li soti nan yon etid ki fèt nan Dortmund, an Almay, ki pibliye EEG 608 granmoun ak lisans CC0, ki pèmèt tout moun sèvi avè l. Nou pran premye moun nan lis la ki gen ant 20 ak 35 an epi ki gen yon anrejistreman san koupe, anvan nou te wè EEG li.',
          'Kaptè nou montre a, Oz, dèyè tèt la. Yo mezire tansyon li parapò ak yon lòt kaptè, FCz, ki pi devan. Moso a kòmanse nan 60yèm segonn chak anrejistreman. Nou retire varyasyon ki lant anpil yo, epi nou diminye kantite mezi pa segonn soti 1 000 rive 128.',
        ],
      },
      { titre: 'Menm kalkil la an Python', lignes: [['Sit la separe onn yo ak yon transfòme Fourier, yon kalkil ki dekonpoze yon siyal an onn senp. Yon ', { texte: 'dezyèm pwogram, an Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/eeg/eeg.py' }, ', prepare moso a epi refè kalkil sa a. Yon tès otomatik konpare toude: pou chak gwoup onn, diferans lan pi piti pase yon milyèm mikwovòl.']] },
    ],
  },
  projet: {
    description: 'Poukisa Neuromiwa egziste, kijan sit la fèt, kote done yo soti, ki limit li genyen ak tout sous li yo.',
    sections: [
      {
        lignes: [
          'Kisa sèvo a ak entèlijans atifisyèl (IA) genyen an komen tout bon? Neuromiwa soti nan kesyon sa a. Sit la montre yon sèvo moun, depi sèvo antye a rive nan atòm yo, epi li konpare plizyè etap ak sa ki koresponn ak yo nan yon IA.',
          'Chak konparezon bay yon konklizyon, pa egzanp « Pwobableman menm prensip » oswa « Resanblans ki ka twonpe », epi li site sous li yo.',
        ],
      },
      {
        titre: 'Kiyès ki fè Neuromiwa',
        lignes: [
          ['Neuromiwa se yon pwojè pèsonèl Angie-Reyna Leddycia Saint-Vil, ki soti nan rechèch pèsonèl ak premye pa nan newoteknoloji. Li mache ak de tèm nan ', { texte: 'pòtfolyo a', lien: 'https://svarl.dev/ht/index.html' }, ': modelize aktivite newòn yo epi etidye pèsepsyon nan yon anviwònman imèsif.'],
          'Angie-Reyna Leddycia Saint-Vil defini pwojè a, chwazi done yo epi deside sa ki pibliye.',
          ['Pou w poze yon kesyon oswa siyale yon erè, sèvi ak ', contact, '.'],
        ],
      },
      {
        titre: 'Kijan yon vi fèt',
        liste: [
          'Chwazi done yo: yo piblik, lisans yo pèmèt nou sèvi ak yo (CC0 oswa CC BY), epi nou note kote yo soti.',
          'Prepare modèl la: pwogram Python ak lojisyèl Blender fè yo tounen yon modèl 3D ki lejè ase pou yon telefòn.',
          'Anime l: sit la montre modèl sa a ak Three.js, yon zouti 3D pou entènèt. Enpilsyon newòn nan swiv ekwasyon Hodgkin ak Huxley te pibliye an 1952.',
          'Esplike l: chak kat egziste an franse, an kreyòl ayisyen ak an anglè, epi li site sous li yo.',
          'Kontwole l: tès otomatik verifye kalkil yo, tèks yo ak jan paj yo parèt. Kalkil newòn pou regle a ak kalkil EEG a egziste an Python tou, epi yo konpare toude vèsyon yo.',
        ],
      },
      {
        titre: 'Sa ki fèt pou pwojè a, sa ki soti lòt kote',
        liste: [
          'Sa ki fèt pou Neuromiwa: sèn 3D yo, pwogram ki kalkile aktivite newòn nan, konparezon yo, tèks yo ak sit la.',
          'Lojisyèl ki soti lòt kote: Next.js, React, Three.js, meshoptimizer ak Zod pou sit la; Blender, Python ak SynthSeg pou prepare modèl yo.',
          'Done ki soti lòt kote: sa ki nan lis ki vini apre a.',
        ],
      },
      {
        titre: 'Kote done yo soti',
        liste: [
          'Sèvo: IRM sèvo yon fanm 58 an, yo te konsève apre lanmò li (Edlow et al., 2019).',
          'Fèso fib ak lòb: IRM yon lòt moun, ki an sante (Snoek et al., 2021).',
          'Gwo atè: IRM yon twazyèm moun (Di Noto et al., 2023).',
          'Kòtèks ak sinaps: yon moso nan kòtèks yon moun ki te fè operasyon pou epilepsi, yo te pran foto l ak yon mikwoskòp elektwonik (Shapson-Coe et al., 2024).',
          'Newòn: yon selil nan kòtèks yon fanm granmoun, yo te trase l apati yon tranch tisi (Molnár et al., 2016).',
          'Molekil: twa pwoteyin moun ki soti nan Protein Data Bank, yon baz done piblik (Pan et al., 2019; Mandala ak MacKinnon, 2025; Wang et al., 2021).',
          'Grafik fanm ak gason: volim sèvo ki soti nan de etid, AOMIC ID1000 (Snoek et al., 2021) ak Dallas Lifespan Brain Study (Park et al., 2025).',
          'EEG: aktivite elektrik sèvo yon lòt moun ki an sante, pandan l ap repoze (Getzmann et al., 2024).',
          'Tèt nan entwodiksyon an: yon kò 3D ki soti nan lojisyèl lib MakeHuman, nou retravay li pou sit la.',
          ['Detay sou chak fichye ak lisans li nan ', { texte: 'lis kredi yo', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/CREDITS.md' }, '.'],
        ],
      },
      {
        titre: 'Sa nou verifye',
        liste: [
          'Kalkil newòn nan: nan aksòn jeyan kalma a, gwo fib yo te etidye an 1952, pwogram nou an jwenn yon enpilsyon ki fè 18,7 mèt pa segonn. Hodgkin ak Huxley te kalkile 18,8.',
          'Konparezon yo: nou pa ka pibliye sit la si gen yonn ladan yo ki manke yon konklizyon oswa yon sous.',
          'Jan imaj yo koule: sou yon telefòn Galaxy A16, chak vi montre omwen 42 imaj pa segonn an mwayèn (nou mezire sa 29 desanm 2026, anvan nou te ajoute lòb yo ak ti sèvo « Ou la a »). Lè telefòn sa a cho anpil, sinaps la desann anba 30.',
        ],
      },
      {
        titre: 'Limit yo',
        liste: [
          'Se pa tout vi yo ki soti nan menm moun nan. Se pa yon sèl sèvo nou swiv depi nan kòmansman rive nan fen.',
          'Ekwasyon newòn nan soti nan kalma, yo pa soti nan moun. Kantite siyal ki fè yon enpilsyon pati, se nou ki chwazi l pou demonstrasyon an.',
          'Se òdinatè ki kalkile chemen fib yo. Li konn twonpe l, sitou kote fèso yo kwaze.',
          'Limit lòb yo apwoksimatif, sof ant lòb fwontal la ak lòb paryetal la.',
          'Siyal yo, iyon yo, vezikil yo ak koulè yo desine, yo pa mezire. Chak vi di sa ki desine.',
          'Pou pifò sous yo, se rezime a nou li. Pou kèk ladan yo, nou li moso. Nou pa li okenn nan nèt.',
        ],
      },
      { titre: 'Gade kòd la', lignes: [['Kòd la piblik: ou ka li l sou ', { texte: 'GitHub', lien: 'https://github.com/Leddycia/neuromiwa' }, ', men ou bezwen yon otorizasyon ekri pou w sèvi ak li.']] },
    ],
    sources: { titre: 'Tout sous yo', phrase: 'Atik, liv ak kou nou konsilte pou prepare sit la, klase pa sijè.', themes: { cerveau: 'Sèvo a', ia: 'IA', pont: 'Sèvo a konpare ak IA' } },
  },
  plan: { description: 'Tout paj Neuromiwa yo, soti nan tout sèvo a rive nan atòm yo.' },
  'mentions-legales': {
    description: 'Ki moun ki pibliye Neuromiwa, ki moun ki ebèje l ak sa ou ka fè ak sa ki ladan l.',
    sections: [
      { titre: 'Editè', lignes: ['Neuromiwa se yon pwojè pèsonèl. Angie-Reyna Leddycia Saint-Vil kreye l, pibliye l epi responsab piblikasyon an.'] },
      { titre: 'Ebèjè', lignes: [['Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, Etazini. Sit: ', { texte: 'vercel.com', lien: 'https://vercel.com/' }, '.']] },
      {
        titre: 'Dwa otè',
        lignes: [
          ['Ou ka vizite sit la epi pataje adrès li yo lib. Pou nenpòt lòt itilizasyon tèks yo, imaj yo, modèl 3D yo oswa kòd la, ou bezwen yon otorizasyon ekri: gade ', { texte: 'lisans lan', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/LICENSE' }, '.'],
          ['Done syantifik ak lojisyèl ki soti lòt kote kenbe pwòp lisans yo: gade ', { texte: 'lis kredi yo', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/CREDITS.md' }, '.'],
        ],
      },
      { titre: 'Enfòmasyon medikal', lignes: ['Sit sa a fèt pou aprann. Li pa bay okenn konsèy medikal epi li pa ranplase yon konsiltasyon. Pou tout kesyon sante, pale ak yon pwofesyonèl.'] },
      { titre: 'Kontak', lignes: [['Pou poze yon kesyon, siyale yon erè oswa mande yon otorizasyon, sèvi ak ', contact, '.']] },
    ],
  },
  confidentialite: {
    description: 'Done Neuromiwa pa mande w, sa ebèjè a resevwa ak dwa ou yo.',
    sections: [
      { lignes: ['Neuromiwa pa mande w okenn done pèsonèl: pa gen kont, pa gen fòmilè, pa gen piblisite, pa gen mezi odyans.'] },
      { titre: 'Responsab', lignes: ['Angie-Reyna Leddycia Saint-Vil, ki pibliye sit la.'] },
      {
        titre: 'Sa ebèjè a resevwa',
        lignes: [
          'Pou montre yon paj, navigatè w la voye adrès IP ou ak enfòmasyon teknik, tankou kalite aparèy la, bay Vercel, ebèjè a. Yo sèvi pou delivre paj yo epi pwoteje sèvis la. Tretman sa a chita sou enterè lejitim pou fè sit la mache an sekirite.',
          ['Se Vercel ki deside konbyen tan li kenbe enfòmasyon sa yo, epi yo ka trete Ozetazini. Konpayi an deklare li respekte kad pwoteksyon done ant Inyon Ewopeyen an ak Etazini. Detay yo nan ', { texte: 'règ konfidansyalite li', lien: 'https://vercel.com/legal/privacy-policy' }, '.'],
        ],
      },
      {
        titre: 'Sa ki rete sou aparèy ou',
        lignes: [
          'Reglaj ou yo ak bon repons ou yo nan quiz la rete nan navigatè w la, nou pa janm resevwa yo. Paj « {cookies} », anba paj sa a, dekri yo epi li pèmèt ou efase yo.',
          'Sou telefòn, si w aktive enklinezon an, mouvman aparèy la sèvi sèlman pou oryante vi a. Nou pa anrejistre yo ni voye yo.',
        ],
      },
      { titre: 'Lyen ki ale sou lòt sit', lignes: ['Sous syantifik yo louvri sou lòt sit, ki gen pwòp règ yo.'] },
      {
        titre: 'Dwa ou yo',
        lignes: [
          ['Ou ka mande pou w wè, korije oswa efase done ki konsène w, limite jan yo sèvi avè yo oswa opoze w, ak ', contact, '.'],
          ['Ou ka pote plent tou bay otorite pwoteksyon done nan peyi w. An Frans, se ', { texte: 'CNIL', lien: 'https://www.cnil.fr/fr/plaintes' }, '.'],
        ],
      },
    ],
  },
  cookies: {
    description: 'Neuromiwa pa sèvi ak okenn cookie. Men sa navigatè w la kenbe, ak kijan pou w efase l.',
    sections: [
      { lignes: ['Neuromiwa pa sèvi ak okenn cookie. Navigatè w la kenbe sèlman reglaj ou yo ak bon repons ou yo nan quiz la, nan estokaj lokal li.'] },
      {
        titre: 'Sa ki kenbe',
        liste: [
          'neuromiwa.preferences: afichaj ak animasyon ou chwazi, enklinezon telefòn nan, bon repons ou yo nan quiz la, epi si w deja wè entwodiksyon an ak gid la.',
          'neuromiwa.langue: lang ou chwazi nan meni an.',
        ],
      },
      { titre: 'Pandan konbyen tan', lignes: ['Jiskaske w efase yo, isit la oswa nan navigatè w la. Gen navigatè ki efase yo poukont yo apre yon peryòd san vizit.'] },
      {
        titre: 'Poukisa pa gen okenn avi ki parèt',
        lignes: [['Enfòmasyon sa yo sèvi sèlman pou montre sit la jan ou mande l epi pou jwenn kote ou te rive nan quiz la. Yo pa pèmèt ni idantifye w ni swiv ou. Dapre ', { texte: 'règ CNIL yo', lien: 'https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/faq' }, ', itilizasyon sa a pa mande konsantman.']],
      },
      { titre: 'Efase reglaj ou yo', lignes: ['Lè sa a, sit la reprann reglaj depa li yo, epi quiz la rekòmanse depi zewo. L ap pwopoze w entwodiksyon an ak gid la ankò.'] },
    ],
  },
  accessibilite: {
    description: 'Sa Neuromiwa fè pou tout moun ka vizite l, ak limit li yo.',
    sections: [
      {
        titre: 'Sa ki deja la',
        liste: [
          'Ou ka li tout tèks yo san 3D, ak afichaj « {texte} » nan reglaj yo.',
          'Tout bouton, lis ak reglaj yo mache ak klavye.',
          'Ou ka redui animasyon yo nan reglaj yo. Sit la swiv chwa ki fèt sou aparèy ou tou.',
          'Kontwòl otomatik verifye kontras yo, non bouton yo ak estrikti prensipal paj yo, dapre règ WCAG 2.2, nivo AA.',
        ],
      },
      { titre: 'Sa ki gen limit', lignes: ['Pou vire toutotou modèl la epi zoume, ou bezwen yon sourit oswa yon ekran taktil. Ak klavye, gen yon bouton ki chanje ang vi sèvo a, men pa pa lòt vi yo.', 'Lektè ekran pa dekri sèn 3D a: menm enfòmasyon yo nan lis « {structures} ». Kontwòl otomatik yo pa ranplase yon odit konplè, ki poko fèt.'] },
      { titre: 'Siyale yon difikilte', lignes: [['Gen yon bagay ki bloke w? Di nou sa ak ', contact, ', epi presize paj la ak aparèy ou.']] },
    ],
  },
};

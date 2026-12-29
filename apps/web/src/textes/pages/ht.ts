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
      { titre: 'Pase soti nan sèvo a rive nan molekil yo', lignes: ['Senk bouton, « {cerveau} », « {cortex} », « {neurone} », « {synapse} » ak « {canaux} », la pandan tout vizit la. Sou sèvo a, « {entrer} » fè w pase anndan l. Ou ka zoume tou: lè w pi pre, ou plonje nan vi ki vin apre a; lè w pi lwen, ou remonte.'] },
      { titre: 'Konnen kote ou ye', lignes: ['Ba ki gen senk vi yo montre nan kilès ou ye. Lè ou chwazi yon pati, chemen ki anlè paj la, pa egzanp « {cerveau} › Ipokanp goch », mennen w tounen nan vi a. Logo a mennen w nan akèy la, epi bouton Retounen navigatè a mache tou.'] },
      { titre: 'Li enfòmasyon yo', lignes: ['Touche yon pati nan modèl la, oswa chwazi l dapre non li ak « {structures} ». Sou telefòn, ikòn enfòmasyon an louvri kat li apre sa.'] },
      { titre: 'Konpare sèvo a ak IA', lignes: ['« {miroir} » mete yon imaj IA a bò kote sèvo a. Glise manch lan pou w wè plis nan youn oswa nan lòt. « {fermerMiroir} » kite sèvo a poukont li.', 'Nan vi « {neurone} », « {reglerIA} » louvri yon newòn atifisyèl. Chanje antre li yo ak pwa li yo: kalkil la ak rezilta a swiv touswit.'] },
      { titre: 'Teste konesans ou', lignes: ['Nan « {menu} », « {quiz} » poze twa kesyon sou chak vi. Bon repons ou yo konte epi yo rete sou aparèy sa a. « {cookies} », nan meni an ak anba paj yo, pèmèt ou efase yo.'] },
      { titre: 'Si 3D a lan oswa li pa parèt', lignes: ['Nan « {menu} », chwazi afichaj « {legere} », oswa « {texte} » pou w li tout bagay san 3D. Ou ka chanje lang lan epi redui animasyon yo tou.'] },
    ],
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

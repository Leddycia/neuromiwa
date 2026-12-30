'use client';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Langue, Question } from '@neuromiwa/content';
import type { Demande } from '@neuromiwa/engine';
import { demanderInclinaison, ecouterInclinaison, NEUTRE } from '@neuromiwa/engine/inclinaison';
import { aSonImage } from '@neuromiwa/scenes/fixes';
import { ORIGINES } from '@neuromiwa/scenes/situation';
import { JEU as OUVERTURE } from '@neuromiwa/scenes/ouverture';
import { JEUX as TRANSMISSIONS } from '@neuromiwa/scenes/transmission';
import { Carte, Comparaison, Liste, Miroir, Regle, Reperes, type Repere } from '@neuromiwa/ui';
import { adresse, ANCRE_MIROIR, lirePoint, lireScene } from './adresses';
import { allerA, basculerMiroir, comparaisonVoulue, useMiroir } from './ancre';
import { BoutonAngle } from './BoutonAngle';
import { nomsDesBoutons } from './Contenu';
import { Courbe } from './Courbe';
import { detailsDe } from './details';
import { Echelles } from './Echelles';
import { useEcran } from './ecran';
import { EnTete } from './EnTete';
import { Etiquettes, type Etiquette } from './Etiquettes';
import { GraphiqueGroupes } from './GraphiqueGroupes';
import { Guide, InvitationGuide } from './Guide';
import { Ici, type Place } from './Ici';
import { Cadre, Image, ImageFixe } from './ImageFixe';
import { useFond } from './images';
import { LiensInformation } from './LiensInformation';
import type { Mondes } from './mondes';
import { filVisite } from './navigation';
import { nombre } from './nombre';
import { PanneauAide } from './PanneauAide';
import { PanneauMenu } from './PanneauMenu';
import { PanneauQuiz } from './PanneauQuiz';
import { changer, useCalme, usePenchable, usePreferences, useTactile } from './preferences';
import { adresseReponse } from './etapesQuiz';
import { ReglageForce } from './ReglageForce';
import { ReglageIA } from './ReglageIA';
import { apresAffichage } from './apresAffichage';
import { suivreIci } from './suivreIci';
import type { Textes } from './textes';
import type { Navigation } from './textes/navigation';
import type { Page } from './textes/pages';
import { Traversee } from './Traversee';
import { useEntreeFixe } from './useEntreeFixe';
import { useEssai } from './useEssai';
import { useForce } from './useForce';
import { useGuide } from './useGuide';
import { useMoteur } from './useMoteur';
import { useReglageIA } from './useReglageIA';
import { useReperes } from './useReperes';
import { useSituation } from './useSituation';
import { useTransmission } from './useTransmission';
import { useTraversee } from './useTraversee';

export interface ProprietesVisite {
  readonly langue: Langue;
  readonly depart: string; // l'échelle de la page ouverte ; ensuite, l'adresse décide
  readonly mondes: Mondes;
  readonly textes: Textes;
  readonly nav: Navigation;
  readonly aide: Page;
  readonly questions: readonly Question[];
  readonly preversion: boolean;
}
const AVIS_MS = 9000;
const TITRE_MS = 3000; // le temps que la caméra arrive
const AUCUN: readonly Repere[] = [];
const MINCES: readonly string[] = ['cortex']; // de côté ou de dessus, une scène mince ne montre que sa tranche

export function Visite({ langue, depart, mondes, textes, nav, aide, questions, preversion }: ProprietesVisite): ReactNode {
  const chemin = usePathname();
  const connues = useMemo(() => Object.keys(mondes), [mondes]);
  const scene = lireScene(chemin, connues, depart);
  const monde = mondes[scene];
  if (!monde) throw new Error(`Échelle inconnue : ${scene}`);
  const { fiches, suites, structures, comparaisons, couches, eclairages, sourcesIA } = monde;
  const cartes = useMemo(() => [...fiches, ...eclairages].map((c) => c.id), [eclairages, fiches]); // tout ce qui a une carte, et donc une adresse
  const point = lirePoint(chemin, cartes);
  const { image, inclinaison } = usePreferences();
  const penchable = usePenchable();
  const calme = useCalme();
  const conteneur = useRef<HTMLDivElement>(null);
  const boutonListe = useRef<HTMLButtonElement>(null);
  const boutonMiroir = useRef<HTMLButtonElement>(null);
  const calque = useRef<HTMLDivElement>(null);
  const part = useRef(1);
  const [rang, setRang] = useState(0);
  const miroir = useMiroir() && comparaisons.length > 0;
  const [listeOuverte, setListeOuverte] = useState(false);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [aideOuverte, setAideOuverte] = useState(false);
  const [quizOuvert, setQuizOuvert] = useState(false);
  const tactile = useTactile();
  // Sur téléphone, une carte ne s'ouvre que par son icône. On retient ce qui était affiché à ce moment : dès que le choix change, la carte est refermée.
  const ecran = useEcran();
  const parIcone = ecran === 'etroit';
  const affiche = `${scene} ${point ?? ''} ${miroir}`;
  const [lue, setLue] = useState<string | null>(null);
  const montrerCarte = !parIcone || lue === affiche;
  const aLire = useRef<string | null>(null); // la carte demandée depuis le quiz : elle s'ouvre dès que sa vue est là, même sur téléphone
  useEffect(() => {
    const demandee = aLire.current === affiche;
    if (demandee) aLire.current = null;
    setLue(demandee ? affiche : null);
  }, [affiche]);
  useEffect(() => { if (miroir) setListeOuverte(false); }, [miroir]); // la comparaison peut aussi s'ouvrir avec Retour : la liste laisse sa place
  useEffect(() => { // une adresse peut demander une comparaison précise
    const voulue = miroir ? comparaisons.findIndex((c) => c.id === comparaisonVoulue()) : -1;
    if (voulue >= 0) setRang(voulue);
  }, [comparaisons, miroir]);

  // L'adresse est la seule mémoire du choix : le bouton Retour et les liens partagés marchent toujours.
  const choisir = useCallback((id: string | null) => {
    setListeOuverte(false);
    if (id && !cartes.includes(id)) return; // structure sans carte
    if (id !== lirePoint(location.pathname, cartes)) history.pushState(null, '', adresse(langue, scene, id) + location.search + location.hash);
  }, [cartes, langue, scene]);
  const toucher = useCallback((id: string | null) => {
    if (id === null) setLue(null); // à côté du modèle : la carte ouverte se ferme
    choisir(id);
  }, [choisir]);
  const [avis, setAvis] = useState(false); // l'autre échelle n'a pas pu se charger
  const choisirScene = useCallback((id: string) => {
    setListeOuverte(false);
    setAvis(false);
    if (connues.includes(id) && id !== lireScene(location.pathname, connues, depart)) history.pushState(null, '', adresse(langue, id) + location.search + location.hash);
  }, [connues, depart, langue]);
  const resterIci = useCallback((id: string) => { aLire.current = null; choisirScene(id); setAvis(true); }, [choisirScene]);
  useEffect(() => {
    if (!avis) return;
    const minuteur = setTimeout(() => { setAvis(false); }, AVIS_MS);
    return () => { clearTimeout(minuteur); };
  }, [avis]);
  const commandes = useRef<HTMLElement>(null);
  const { etat: traversee, entrer, finir, abandonner, revoir } = useTraversee((mondes[depart]?.couches.length ?? 0) > 0, point !== null);
  const enTraversee = traversee === 'avant' || traversee === 'cours';
  const { phase, lieu, dedans, regle, moteur, etape, relancer } = useMoteur(conteneur, {
    scene, image, calme, essais: preversion, entree: traversee === 'inconnue' ? traversee : enTraversee, surToucher: toucher, surEchec: resterIci, surSeuil: choisirScene, surFinEntree: finir,
  });
  const { partie, visiteur } = useSituation(moteur, scene);
  useEffect(() => { if (traversee === 'cours') moteur?.commencer(); else if (traversee === null) moteur?.passer(); }, [moteur, traversee]);
  const sansModele = phase === 'texte' || phase === 'panne';
  const enPassage = lieu === 'plongee' || lieu === 'remontee';
  const guide = useGuide({ point, miroir, scene, en3D: !sansModele, avecMiroir: comparaisons.length > 0, pret: ecran !== null && !enTraversee && (sansModele || phase === 'prete'), toile: conteneur });
  const suivreGuide = (): void => { setAideOuverte(false); setListeOuverte(false); if (enTraversee) finir(); basculerMiroir(false); guide.commencer(); }; // comparaison fermée : le guide montre comment l'ouvrir
  const entreeFixe = useEntreeFixe(couches, sansModele && traversee === 'cours', finir);
  useFond(conteneur, scene, sansModele && traversee !== 'inconnue');
  const essai = useEssai(sansModele && scene === 'neurone');
  const { force, annoncee, changer: changerForce, oublier } = useForce(scene);
  const transmission = useTransmission(!sansModele ? null : scene === 'synapse' ? TRANSMISSIONS[force] : scene === 'canaux' ? OUVERTURE : null);
  const geste = scene === 'neurone' ? essai : scene === 'synapse' || scene === 'canaux' ? transmission : undefined; // le geste de cette échelle, quand il n'y a pas de 3D
  const sansEntree = phase === 'panne' || (phase === 'prete' && moteur?.aEntree === false); // en texte seul, elle se fait en images ; après une panne, seulement si on demande à la revoir
  useEffect(() => { if (sansEntree) abandonner(); }, [sansEntree, abandonner]);
  const venaitDEntrer = useRef(false);
  useEffect(() => { // l'entrée finie, le clavier arrive sur la visite
    if (venaitDEntrer.current && !enTraversee && document.activeElement === document.body) commandes.current?.focus({ preventScroll: true });
    venaitDEntrer.current = enTraversee;
  }, [enTraversee]);
  const sceneAvant = useRef(scene);
  useEffect(() => { // on a changé d'échelle : le lien suivi a disparu, le clavier reste sur la visite
    if (sceneAvant.current === scene) return;
    sceneAvant.current = scene;
    return apresAffichage(() => { if (document.activeElement === document.body) commandes.current?.focus({ preventScroll: true }); });
  }, [scene]);
  const revoirEntree = (): void => { setMenuOuvert(false); setListeOuverte(false); choisir(null); basculerMiroir(false); revoir(); if (!sansModele) relancer(); };
  const partirVers = (id: string): void => { if (enTraversee) abandonner(); choisirScene(id); }; // l'introduction quittée en route sera proposée à la prochaine visite
  const eclairage = eclairages.find((e) => e.id === point);
  const piece = eclairage ? null : point; // un éclairage parle du cerveau entier : aucune pièce n'est isolée
  useEffect(() => { moteur?.choisir(piece); }, [moteur, piece]);
  const { ouvert: iaOuverte, fermer: fermerIA, ...ia } = useReglageIA(moteur, affiche, miroir && !point && !enTraversee && !enPassage && sourcesIA.length > 0);
  const etiquettes = useMemo((): readonly Etiquette[] => [...ia.reglage.keys()].map((i) => ({ id: `entree-${i + 1}`, nom: textes.neuroneIA.entree.replace('{n}', String(i + 1)) })).concat({ id: 'resultat', nom: textes.neuroneIA.sortie }), [ia.reglage.length, textes]);
  useEffect(() => { moteur?.regler('synapse', force); }, [moteur, force]);
  useEffect(() => { moteur?.couper(part.current); }, [moteur]); // le miroir a pu bouger pendant le chargement
  const proposerInclinaison = penchable && !calme;
  const penche = proposerInclinaison && inclinaison; // une fois activée, seul le réglage « Mouvement » la coupe
  const resteAActiver = proposerInclinaison && !inclinaison;
  useEffect(() => {
    if (!moteur || !penche) return;
    const arreter = ecouterInclinaison(moteur.incliner);
    return () => { arreter(); moteur.incliner(NEUTRE); };
  }, [moteur, penche]);
  const activerInclinaison = (): void => {
    void demanderInclinaison().then((permis) => { if (permis) { changer({ inclinaison: true }); setMenuOuvert(false); } });
  };

  const fermerCarte = useCallback(() => { if (parIcone) setLue(null); else choisir(null); }, [choisir, parIcone]); // sur téléphone, la structure reste choisie, avec son icône
  const ouvrirMiroir = (): void => { setListeOuverte(false); if (point) choisir(null); basculerMiroir(true); };
  const ouvrirIA = (): void => { setListeOuverte(false); if (point) choisir(null); ia.ouvrir(`${scene}  ${miroir}`); }; // la carte de la partie choisie laisse sa place
  const fermerMiroir = useCallback(() => { basculerMiroir(false); }, []);
  const comparaisonActuelle = comparaisons[rang % comparaisons.length];
  const voirReponse = (q: Question): void => {
    setQuizOuvert(false);
    setListeOuverte(false);
    setAvis(false);
    if (enTraversee) abandonner();
    if ('comparaison' in q.vers) { const { comparaison: voulue } = q.vers; setRang(mondes[q.scene]?.comparaisons.findIndex((c) => c.id === voulue) ?? 0); }
    const cible = `${q.scene} ${'partie' in q.vers ? q.vers.partie : ''} ${'comparaison' in q.vers}`;
    if (cible === affiche) setLue(affiche); else { aLire.current = cible; allerA(adresseReponse(langue, q)); }
  };
  // Une carte se ferme au bouton, au clavier ou avec Retour. Si le clavier était dedans, il revient au bouton qui l'ouvre.
  // Quand la comparaison prend sa place, c'est elle qui reçoit le clavier.
  // Sur téléphone, il va à l'icône de la structure choisie, ou de la carte refermée.
  const avant = useRef({ point, miroir, montrerCarte, ecran, scene });
  useEffect(() => {
    const { point: ancien, miroir: ouvert, montrerCarte: montree, ecran: connu, scene: quittee } = avant.current;
    avant.current = { point, miroir, montrerCarte, ecran, scene };
    if (document.activeElement !== document.body || connu !== ecran || quittee !== scene) return; // la page arrive, le téléphone tourne ou l'échelle change : rien n'a été fermé
    const versIcone = !montrerCarte && (point ? point !== ancien || montree : miroir && montree);
    const icone = versIcone ? Array.from(calque.current?.querySelectorAll<HTMLElement>(`[data-id="${point ?? comparaisonActuelle?.id}"]`) ?? []).find((i) => i.style.visibility === 'visible') : null; // une icône hors de l'écran ne reçoit pas le clavier
    const bouton = ouvert && !miroir || versIcone && !point ? boutonMiroir : versIcone || ancien && !point ? boutonListe : null;
    (icone ?? (bouton && (bouton.current ?? boutonMiroir.current)))?.focus({ preventScroll: true }); // pendant la comparaison, la liste n'a pas de bouton
  }, [point, miroir, montrerCarte, ecran, scene]);
  const fermerListe = useCallback(() => { setListeOuverte(false); boutonListe.current?.focus(); }, []);
  const { etape: guideOuvert, quitter: quitterGuide } = guide;
  useEffect(() => {
    const surTouche = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || menuOuvert || aideOuverte || quizOuvert) return;
      if (enTraversee) finir(); else if (listeOuverte) fermerListe(); else if (iaOuverte) fermerIA(); else if (parIcone && lue === affiche) setLue(null); else if (point) choisir(null); else if (miroir) fermerMiroir(); else if (guideOuvert) quitterGuide();
    };
    addEventListener('keydown', surTouche);
    return () => { removeEventListener('keydown', surTouche); };
  }, [affiche, aideOuverte, choisir, enTraversee, fermerIA, fermerListe, fermerMiroir, finir, guideOuvert, iaOuverte, listeOuverte, lue, menuOuvert, miroir, parIcone, point, quitterGuide, quizOuvert]);

  const elements = useMemo(() => [
    ...eclairages.map((e) => ({ id: e.id, nom: e.nom, adresse: adresse(langue, scene, e.id) })),
    ...fiches.map((f) => ({ id: f.id, nom: f.nom, adresse: adresse(langue, scene, f.id), couleur: structures.find((s) => s.id === f.id)?.couleur ?? '#fff3ed' })),
  ], [eclairages, fiches, langue, scene, structures]);
  const fiche = fiches.find((f) => f.id === point);
  const structure = structures.find((s) => s.id === point);
  const texteImage = (textes.images[scene] ?? '{nom}').replace('{nom}', fiche?.nom ?? '');
  const nomPage = fiche?.nom ?? eclairage?.nom ?? textes.scenes[scene] ?? scene;
  const prete = phase === 'prete' && moteur !== null && !enTraversee;
  const suite = point ? suites[point] : undefined;
  const comparaison = miroir && !point && montrerCarte && !iaOuverte ? comparaisonActuelle : undefined;
  const ficheLue = montrerCarte ? fiche : undefined;
  const eclairageLu = montrerCarte ? eclairage : undefined;
  const enLecture = Boolean(ficheLue ?? eclairageLu);
  const surUnePartie = ficheLue !== undefined || iaOuverte;
  useEffect(() => { moteur?.lire(surUnePartie); }, [moteur, surUnePartie]);
  const avecIcones = parIcone && !montrerCarte && !iaOuverte && !enTraversee && !enPassage;
  const reperes = useMemo((): readonly Repere[] => {
    if (!avecIcones) return AUCUN;
    if (fiche) return [{ id: fiche.id, face: 'cerveau', nom: fiche.nom }, ...(miroir && suites[fiche.id] ? [{ id: fiche.id, face: 'machine', nom: textes.carte.ia } as const] : [])];
    if (eclairage) return [{ id: eclairage.id, face: 'cerveau', nom: eclairage.nom }];
    return miroir ? comparaisons.flatMap((c) => [{ id: c.id, face: 'cerveau', nom: c.cerveau }, { id: c.id, face: 'machine', nom: c.machine }] as const) : AUCUN;
  }, [avecIcones, comparaisons, eclairage, fiche, miroir, suites, textes]);
  const demandes: readonly Demande[] = reperes;
  const reposer = useReperes(calque, { scene, demandes, moteur: phase === 'prete' ? moteur : null, miroir, part, toile: conteneur });
  const deplacerMiroir = useCallback((nouvelle: number) => { part.current = nouvelle; moteur?.couper(nouvelle); reposer(); }, [moteur, reposer]);
  const ouvrirCarte = (id: string): void => {
    const voulue = comparaisons.findIndex((c) => c.id === id);
    if (!point && voulue >= 0) setRang(voulue);
    setLue(affiche);
  };
  useEffect(() => { // l'onglet et l'historique suivent. Jamais pendant un déplacement : redessiner l'onglet fait attendre la 3D de 80 à 150 ms.
    if (enPassage) return;
    const minuteur = setTimeout(() => { document.title = `${nomPage} | Neuromiwa`; }, phase === 'prete' ? TITRE_MS : 0);
    return () => { clearTimeout(minuteur); };
  }, [nomPage, enPassage, phase]);
  const action = textes.actions[scene]; // le geste propre à cette échelle
  const placeLibre = !parIcone || (!comparaison && !enLecture && !iaOuverte && reperes.length === 0); // sur téléphone, elle ne couvre ni carte ni icône
  const envoyer = (): void => { if (parIcone && point) choisir(null); geste?.envoyer(); }; // sur téléphone, l'icône de la structure laisse sa place à la réponse
  const gestePossible = sansModele && geste !== undefined && (!parIcone || (!miroir && !enLecture)); // sans 3D, pas de geste si une carte cache la réponse
  const agir = prete ? moteur.agir : gestePossible ? envoyer : undefined;
  const reglable = scene === 'synapse' && (prete || sansModele) && !enPassage; // aussi quand le miroir est ouvert : le même geste change le poids
  const reglerForce = (nouvelle: typeof force): void => { if (sansModele && point) choisir(null); changerForce(nouvelle); }; // sans 3D, l'image de la structure cacherait le changement
  const declenche = prete ? lieu : geste?.lieu;
  const reponse = annoncee ? textes.force.textes[annoncee] : declenche ? textes.explications[declenche] : undefined; // ce que le visiteur vient de déclencher
  const explication = placeLibre ? reponse : undefined;
  const noms = useMemo(() => nomsDesBoutons(textes, nav), [nav, textes]);
  const volets = suite ? [
    { cle: 'plus', titre: textes.carte.savoirPlus, texte: suite.savoirPlus, chiffre: suite.chiffre, sources: suite.sources },
    { cle: 'ia', titre: textes.carte.ia, texte: suite.ia.texte, verdict: textes.miroir.verdicts[suite.ia.verdict], sources: suite.ia.sources, ouvert: miroir }, // miroir ouvert : la comparaison d'abord
  ] : [];
  // Sur téléphone, la règle se range au-dessus des boutons, quel que soit leur nombre de rangées.
  // De loin, le cerveau entier est devant le visiteur ; pendant la comparaison, la place manque : pas de repère.
  const origine = ORIGINES[scene];
  const nomIci = fiches.find((f) => f.id === partie)?.nom;
  const place: Place | undefined = origine ? { partie: origine.partie, nom: textes.ici[scene] ?? '', point: origine.precise ? 'fixe' : 'aucun' } : partie && nomIci ? { partie, nom: nomIci, point: 'vif' } : undefined;
  const ici = place && !miroir && !enTraversee ? <Ici place={place} titre={textes.ici.titre ?? ''} calme={calme} visiteur={visiteur} /> : null;
  const echelle = prete && regle && !enPassage ? <Regle pixels={regle.pixels} titre={textes.regle} note={calme && !reponse ? undefined : textes.signaux[scene]} texte={`${nombre(langue, regle.valeur)} ${regle.unite}`} /> : null;

  return (
    <div className="visite" data-phase={phase} data-ecran={ecran ?? undefined} data-miroir={miroir} data-carte={enLecture || iaOuverte || comparaison !== undefined} data-ia={iaOuverte} data-liste={listeOuverte} data-scene={scene} data-dedans={dedans} data-face={comparaisons.length > 0} data-traversee={traversee ?? undefined} data-moteur={moteur !== null} data-guide={guide.etape ?? undefined}>
      {entreeFixe ? <ImageFixe nom={`entree-${entreeFixe.couche.id}`} texte="" /> : transmission.image ? <ImageFixe nom={transmission.image} texte="" /> : sansModele && fiche && aSonImage(scene, fiche.id) ? <ImageFixe nom={`${scene}-${fiche.id}`} texte={texteImage} titre={textes.reglages.source} /> : transmission.repos ? <ImageFixe nom={transmission.repos} texte="" /> : null}
      {fiche && aSonImage(scene, fiche.id) ? <noscript><Cadre titre={textes.reglages.source}><Image nom={`${scene}-${fiche.id}`} texte={texteImage} /></Cadre></noscript> : null}
      <div className="face-machine" aria-hidden="true" />
      <div className="toile" ref={conteneur} aria-hidden="true" onPointerDown={() => { setListeOuverte(false); }} />
      {comparaisons.length > 0 && !enTraversee ? <Miroir ouvert={miroir} calme={calme} nom={textes.miroir.poignee} valeur={textes.miroir.valeur} cerveau={textes.miroir.cerveau} machine={textes.miroir.machine} surChanger={deplacerMiroir} /> : null}
      {reperes.length > 0 ? <Reperes cadre={calque} reperes={reperes} information={textes.boutons.information} surOuvrir={ouvrirCarte} /> : null}
      {iaOuverte && prete ? <Etiquettes moteur={moteur} etiquettes={etiquettes} part={part} /> : null}
      <EnTete langue={langue} textes={textes} nav={nav} chemin={chemin} titre={textes.scenes[scene] ?? scene}
        miettes={filVisite(langue, { id: scene, nom: nav.echelles[scene] ?? textes.scenes[scene] ?? scene }, fiche?.nom ?? eclairage?.nom)} surMonter={() => { choisir(null); }}
        lieu={enTraversee ? '' : textes.lieux[prete ? (avis ? 'echec' : enPassage ? `${lieu}-${scene}` : lieu ?? 'attente') : phase] ?? ''} ici={ici} surMenu={suivreIci(() => { setMenuOuvert(true); })} />
      {connues.length > 1 ? <Echelles langue={langue} nav={nav} actuelle={scene} surChoisir={partirVers} /> : null}
      <main className="commandes" ref={commandes} tabIndex={-1}>
        {enTraversee ? (
          <Traversee textes={textes} enCours={traversee === 'cours'} couche={entreeFixe?.couche ?? couches.find((c) => c.id === etape)} attente={phase === 'attente'} suivante={entreeFixe ?? undefined} surEntrer={entrer} surPasser={finir} />
        ) : <>
        {action ? <div className="explication" aria-live="polite">{explication ? <p>{explication}</p> : null}{explication && transmission.lieu ? <p className="note">{textes.signaux[scene]}.</p> : null}</div> : null}
        {essai.serie && essai.reponse && placeLibre ? <Courbe serie={essai.serie} reponse={essai.reponse} textes={textes.essai} ralenti={textes.signaux[scene]} /> : null}
        {parIcone ? echelle : null}
        {guide.etape ? <Guide key={guide.depart} guide={guide} textes={nav.guide} noms={noms} tactile={tactile} parIcone={parIcone} /> : guide.propose ? <InvitationGuide surSuivre={suivreGuide} surMasquer={guide.quitter} textes={nav.guide} /> : null}
        <div className="rang">
          {action && agir ? <button type="button" className="principal" onClick={() => { oublier(); fermerIA(); agir(); }}>{action}</button> : null}
          {reglable ? <ReglageForce langue={langue} textes={textes.force} force={force} miroir={miroir} surChanger={reglerForce} /> : null}
          {miroir && sourcesIA.length > 0 && (prete || sansModele) && !enPassage ? (
            <button type="button" className="versMachine reglerIA" ref={ia.bouton} aria-expanded={iaOuverte} onClick={iaOuverte ? fermerIA : ouvrirIA}>{textes.neuroneIA.bouton}</button>
          ) : null}
          {prete && !action && !miroir && moteur.peutEntrer() ? (
            <button type="button" className="principal" onClick={() => { if (point) choisir(null); moteur.choisir(null); moteur.regarder(dedans ? 'depart' : 'entree'); }}>
              {dedans ? textes.boutons.sortir : textes.boutons.entrer}
            </button>
          ) : null}
          {sansModele ? (
            <button type="button" onClick={() => { if (phase === 'texte') changer({ image: 'legere' }); else relancer(); }}>{textes.boutons.charger3d}</button>
          ) : null}
          {comparaisons.length > 0 ? (
            <button type="button" className="versMachine" ref={boutonMiroir} aria-expanded={miroir} onClick={miroir ? fermerMiroir : ouvrirMiroir}>{miroir ? textes.boutons.fermerMiroir : textes.boutons.miroir}</button>
          ) : null}
          {elements.length > 0 && !miroir ? (
            <button type="button" className="versStructures" ref={boutonListe} aria-expanded={listeOuverte} aria-controls="liste" onClick={() => { setListeOuverte(!listeOuverte); }}>{textes.boutons.structures}</button>
          ) : null}
          {prete && !action && !miroir && !enPassage && !MINCES.includes(scene) ? <BoutonAngle textes={textes} surRegarder={moteur.regarder} /> : null}
        </div>
        {elements.length > 0 ? (
          <Liste id="liste" titre={textes.boutons.structures} fermer={textes.boutons.fermerListe} elements={elements} choix={point} ouverte={listeOuverte} surChoisir={choisir} surFermer={fermerListe} />
        ) : null}
        {ficheLue && structure ? (
          <Carte id={ficheLue.id} nom={ficheLue.nom} phrase={ficheLue.phrase} volets={volets} titreSources={textes.carte.sources} fermer={textes.boutons.fermerCarte} surFermer={fermerCarte}
            details={detailsDe(scene, structure, langue, textes)} />
        ) : null}
        {eclairageLu ? (
          <Carte id={eclairageLu.id} nom={eclairageLu.nom} phrase={eclairageLu.phrase} details={[eclairageLu.detail]} titreSources={textes.carte.sources} fermer={textes.boutons.fermerCarte} surFermer={fermerCarte}
            volets={[{ cle: 'plus', titre: textes.carte.savoirPlus, texte: eclairageLu.savoirPlus, sources: eclairageLu.sources },
              ...(eclairageLu.graphique ? [{ cle: 'etudes', titre: textes.groupes.etudes, texte: textes.groupes.origine, sources: eclairageLu.graphique.sources }] : [])]}>
            {eclairageLu.graphique ? <GraphiqueGroupes groupes={eclairageLu.graphique.groupes} langue={langue} textes={textes.groupes} /> : null}
          </Carte>
        ) : null}
        {iaOuverte ? (
          <ReglageIA langue={langue} textes={textes.neuroneIA} reglage={ia.reglage} sources={sourcesIA} titreSources={textes.carte.sources} fermer={textes.boutons.fermerCarte} surRegler={ia.regler} surFermer={fermerIA} />
        ) : null}
        {comparaison ? (
          <Comparaison id={comparaison.id} cerveau={comparaison.cerveau} machine={comparaison.machine} verdict={textes.miroir.verdicts[comparaison.verdict]}
            points={[{ titre: textes.miroir.rapproche, texte: comparaison.rapproche }, { titre: textes.miroir.casse, texte: comparaison.casse }]}
            titreSources={textes.carte.sources} sources={comparaison.sources}
            note={textes.miroir.illustration}
            suivante={comparaisons.length > 1 ? { texte: textes.miroir.suivante.replace('{n}', String(rang % comparaisons.length + 1)).replace('{total}', String(comparaisons.length)), avancer: () => { setRang(rang + 1); } } : undefined}
            fermer={textes.boutons.fermerCarte} surFermer={parIcone ? fermerCarte : undefined} />
        ) : null}
        </>}
      </main>
      {echelle && !parIcone ? <footer className="pied">{echelle}</footer> : null}
      <PanneauMenu langue={langue} scene={scene} chemin={chemin} ancre={miroir ? ANCRE_MIROIR : ''} textes={textes} nav={nav} ouvert={menuOuvert} surFermer={() => { setMenuOuvert(false); }}
        surQuiz={suivreIci(() => { setMenuOuvert(false); setQuizOuvert(true); })} surAide={suivreIci(() => { setMenuOuvert(false); setAideOuverte(true); })}
        surIncliner={prete && resteAActiver ? activerInclinaison : undefined} surRevoir={couches.length > 0 ? revoirEntree : undefined}>
        <LiensInformation langue={langue} nav={nav} />
      </PanneauMenu>
      <PanneauQuiz langue={langue} questions={questions} textes={textes} nav={nav} depart={scene} ouvert={quizOuvert} surFermer={() => { setQuizOuvert(false); }} surVoir={voirReponse} />
      <PanneauAide textes={textes} nav={nav} aide={aide} noms={noms} ouvert={aideOuverte} surFermer={() => { setAideOuverte(false); }} surGuide={suivreGuide} />
    </div>
  );
}

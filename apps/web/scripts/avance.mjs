// La liste du code 3D que la visite charge après son texte. L'accueil la lit pour le préparer sans l'exécuter.
const SCRIPT = /src="\/_next\/(static\/chunks\/[^"]+\.js)"/g;
const MORCEAU = /"(static\/chunks\/[\w.-]+\.js)"/g;

// « lire » rend le contenu d'un script déjà présent dans la page.
export async function codeDeLaVisite(html, lire) {
  const presents = new Set([...html.matchAll(SCRIPT)].map(([, nom]) => nom));
  const contenus = await Promise.all([...presents].map(lire));
  const liste = [...new Set(contenus.flatMap((contenu) => [...contenu.matchAll(MORCEAU)].map(([, nom]) => nom)))].filter((nom) => !presents.has(nom));
  if (liste.length === 0) throw new Error('Code 3D de la visite introuvable'); // l'outil de construction a changé de format
  return liste.map((nom) => `/_next/${nom}`);
}

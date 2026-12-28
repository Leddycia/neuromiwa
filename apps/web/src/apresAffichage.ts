// Agit une fois l'image affichée, pas pendant qu'elle se prépare. Donner le clavier à un élément oblige à mesurer toute la page :
// au milieu d'un changement d'échelle, cette mesure s'ajoute au reste et l'image se fait attendre. Rend de quoi y renoncer.
export function apresAffichage(agir: () => void): () => void {
  let image = requestAnimationFrame(() => { image = requestAnimationFrame(agir); }); // la première image prépare la page, la seconde la trouve prête
  return () => { cancelAnimationFrame(image); };
}

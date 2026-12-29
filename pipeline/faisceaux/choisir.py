"""Reconnaître un grand faisceau parmi toutes les fibres : par où il passe et où il finit.

Les règles suivent les descriptions anatomiques habituelles. Les régions sont celles de FreeSurfer, déjà
dessinées par AOMIC sur l'image de la même personne : 1000 et plus à gauche, 2000 et plus à droite.
"""
from dataclasses import dataclass, field

import numpy as np
from scipy import ndimage as ndi

BOUT_MM = 5.0  # une fibre s'arrête souvent quelques millimètres avant le cortex, où sa direction se perd
CALLEUX = (251, 252, 253, 254, 255)
TRONC = 16
CERVELET = (7, 8, 46, 47)
MOTRICES = (24, 17)  # gyrus précentral et lobule paracentral
FRONTALES_BASSES = (18, 20, 24, 3)  # aire de Broca et ses voisines
TEMPORALES = (30, 15, 1)  # gyrus temporaux supérieur et moyen, berge du sillon
CINGULAIRES = (2, 10, 23, 26)
INSULA = 35
MONTEE_MM = 14.0  # plus haut au-dessus de l'insula, une fibre a suivi la voie motrice par erreur


@dataclass(frozen=True)
class Regions:
    """Carte des régions à 1 mm et passage des mm du scanner à ses points."""
    etiquettes: np.ndarray
    vers_points: np.ndarray
    vers_mm: np.ndarray
    cartes: dict = field(default_factory=dict, repr=False)  # distances déjà calculées : chacune prend deux secondes

    def distance(self, groupe) -> np.ndarray:
        """Distance de chaque point à ce groupe de régions, en mm (points de 1 mm)."""
        if groupe not in self.cartes:
            self.cartes[groupe] = ndi.distance_transform_edt(~np.isin(self.etiquettes, groupe)).astype(np.float32)
        return self.cartes[groupe]

    def lire(self, carte: np.ndarray, places: np.ndarray) -> np.ndarray:
        p = places.reshape(-1, 3) @ self.vers_points[:3, :3].T + self.vers_points[:3, 3]
        rang = np.clip(np.rint(p).astype(int), 0, np.array(carte.shape) - 1)
        return carte[tuple(rang.T)].reshape(places.shape[:-1])

    def centre(self, groupe) -> np.ndarray:
        p = np.argwhere(np.isin(self.etiquettes, groupe)).mean(axis=0)
        return p @ self.vers_mm[:3, :3].T + self.vers_mm[:3, 3]

    def bornes(self, groupe) -> tuple[np.ndarray, np.ndarray]:
        p = np.argwhere(np.isin(self.etiquettes, groupe)) @ self.vers_mm[:3, :3].T + self.vers_mm[:3, 3]
        return p.min(axis=0), p.max(axis=0)


def _cortex(cote: int, aires) -> tuple[int, ...]:
    return tuple(1000 * cote + a for a in aires)


def _finit(regions: Regions, fibres: np.ndarray, groupe) -> np.ndarray:
    """Pour chaque fibre, si le premier et le dernier point arrivent à ce groupe de régions."""
    return regions.lire(regions.distance(groupe), fibres[:, [0, -1]]) < BOUT_MM


def _reste_du_cote(fibres: np.ndarray, milieu: float, cote: int, marge: float = 0.0) -> np.ndarray:
    ecart = (fibres[..., 0] - milieu) * (-1 if cote == 1 else 1)
    return (ecart > -marge).all(axis=1)


def _evite(regions: Regions, fibres: np.ndarray, groupe) -> np.ndarray:
    return ~np.isin(regions.lire(regions.etiquettes, fibres), groupe).any(axis=1)


def corps_calleux(regions: Regions, fibres: np.ndarray) -> np.ndarray:
    """Traverse le milieu par le corps calleux et avance d'au moins 15 mm dans chaque hémisphère."""
    milieu = regions.centre(CALLEUX)[0]
    passe = (regions.lire(regions.distance(CALLEUX), fibres) < 1.5).any(axis=1)
    x = fibres[..., 0] - milieu
    return passe & (x.min(axis=1) < -15) & (x.max(axis=1) > 15) & _evite(regions, fibres, (TRONC, *CERVELET))


def voie_motrice(regions: Regions, fibres: np.ndarray, cote: int) -> np.ndarray:
    """Du cortex moteur jusqu'au bas du tronc cérébral, sans changer de côté."""
    milieu, (bas, haut) = regions.centre(CALLEUX)[0], regions.bornes((TRONC,))
    seuil = bas[2] + 0.45 * (haut[2] - bas[2])
    dans_le_bas = (regions.lire(regions.distance((TRONC,)), fibres) < 1) & (fibres[..., 2] < seuil)
    # Les fibres motrices descendent à l'avant du tronc. Celles de l'arrière montent du corps vers le cerveau : c'est le toucher.
    devant = np.where(dans_le_bas, fibres[..., 1], np.inf).min(axis=1) > regions.centre((TRONC,))[1]
    return dans_le_bas.any(axis=1) & devant & _evite(regions, fibres, CERVELET) & _finit(regions, fibres, _cortex(cote, MOTRICES)).any(axis=1) & _reste_du_cote(fibres, milieu, cote, 1.0)


def faisceau_arque(regions: Regions, fibres: np.ndarray, cote: int) -> np.ndarray:
    """Du bas du lobe frontal au lobe temporal, en contournant l'insula par l'arrière."""
    frontal, temporal = _finit(regions, fibres, _cortex(cote, FRONTALES_BASSES)), _finit(regions, fibres, _cortex(cote, TEMPORALES))
    relie = (frontal[:, 0] & temporal[:, 1]) | (frontal[:, 1] & temporal[:, 0])
    (bas, haut) = regions.bornes(_cortex(cote, (INSULA,)))
    contourne = (fibres[..., 1].min(axis=1) < bas[1]) & (fibres[..., 2].max(axis=1) > haut[2] - 4) & (fibres[..., 2].max(axis=1) < haut[2] + MONTEE_MM)
    # Entre son virage et le lobe frontal, il passe au-dessus de l'insula. Une fibre qui passe dessous appartient à un autre faisceau.
    rang, virage = np.arange(fibres.shape[1])[None], fibres[..., 1].argmin(axis=1)[:, None]
    vers_l_avant = np.where(frontal[:, :1], rang < virage, rang > virage)
    au_dessus = np.where(vers_l_avant, fibres[..., 2], np.inf).min(axis=1) > (bas[2] + haut[2]) / 2
    return relie & contourne & au_dessus & _reste_du_cote(fibres, regions.centre(CALLEUX)[0], cote)


def cingulum(regions: Regions, fibres: np.ndarray, cote: int) -> np.ndarray:
    """Longe le corps calleux par-dessus, près du milieu, d'avant en arrière."""
    (bas, haut), milieu = regions.bornes(CALLEUX), regions.centre(CALLEUX)[0]
    pres = regions.lire(regions.distance(_cortex(cote, CINGULAIRES)), fibres) < 6
    long = fibres[..., 1].max(axis=1) - fibres[..., 1].min(axis=1) > 0.55 * (haut[1] - bas[1])
    serre = np.abs(fibres[..., 0] - milieu).max(axis=1) < 22
    au_dessus = (fibres[..., 2].max(axis=1) > haut[2] - 2)
    return (pres.mean(axis=1) > 0.75) & long & serre & au_dessus & _reste_du_cote(fibres, milieu, cote)


REGLES = {
    "corps-calleux": corps_calleux,
    **{f"{nom}-{adjectif}": (lambda r, f, regle=regle, cote=cote: regle(r, f, cote))
       for nom, regle, adjectifs in (("voie-motrice", voie_motrice, ("gauche", "droite")),
                                     ("faisceau-arque", faisceau_arque, ("gauche", "droit")),
                                     ("cingulum", cingulum, ("gauche", "droit")))
       for cote, adjectif in enumerate(adjectifs, 1)},
}

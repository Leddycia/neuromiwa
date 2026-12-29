"""Retrouver les artères dans une angiographie par IRM, puis leur axe et leur épaisseur : fonctions pures, sans écriture de fichier.

Dans cette image, le sang qui arrive vite est clair, et le reste sombre.
"""
from dataclasses import dataclass

import numpy as np
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

VOISINS = np.array([d for d in np.ndindex(3, 3, 3) if d > (1, 1, 1)]) - 1  # chaque paire de points voisins une seule fois

PRIX_DU_SOMBRE = 6


@dataclass(frozen=True)
class Branche:
    """Un morceau d'artère : places de son axe et rayon, en mm. `parent` est le rang de la branche d'où il part, ou -1."""
    places: np.ndarray
    rayons: np.ndarray
    parent: int


def tubes(image: np.ndarray, pas_mm: float, tailles_mm: tuple[float, ...], candidats: np.ndarray) -> np.ndarray:
    """Ressemblance à un tube clair, de 0 à 1 (Frangi et al., 1998), calculée aux seuls points candidats."""
    ou = np.nonzero(candidats)
    mieux = np.zeros(len(ou[0]), np.float32)
    for taille in tailles_mm:
        s = taille / pas_mm
        h = np.empty((len(mieux), 3, 3), np.float32)
        for i in range(3):
            for j in range(i, 3):
                ordre = [int(a == i) + int(a == j) for a in range(3)]
                h[:, i, j] = h[:, j, i] = ndi.gaussian_filter(image, s, order=ordre, truncate=3)[ou] * s**2
        v = np.linalg.eigvalsh(h)
        v = np.take_along_axis(v, np.argsort(np.abs(v), axis=1), axis=1)
        a, b, c = v.T  # la plus faible le long du tube, les deux autres en travers
        force = np.sqrt((v**2).sum(axis=1))
        repere = np.percentile(force, 99) / 2
        plat, rond = np.abs(b) / np.maximum(np.abs(c), 1e-6), np.abs(a) / np.sqrt(np.maximum(np.abs(b * c), 1e-12))
        note = (1 - np.exp(-(plat**2) / 0.5)) * np.exp(-(rond**2) / 0.5) * (1 - np.exp(-(force**2) / (2 * repere**2)))
        mieux = np.maximum(mieux, np.where((b < 0) & (c < 0), note, 0))
    carte = np.zeros(image.shape, np.float32)
    carte[ou] = mieux
    return carte


def par_seuils(carte: np.ndarray, faible: float, fort: float, minimum: int) -> np.ndarray:
    """Garde les points au-dessus du seuil faible, s'ils touchent un point au-dessus du seuil fort et forment un morceau assez grand."""
    morceaux, nombre = ndi.label(carte > faible, np.ones((3, 3, 3)))
    if nombre == 0:
        return np.zeros(carte.shape, bool)
    rangs = np.arange(nombre + 1)
    tailles, maxima = np.bincount(morceaux.ravel(), minlength=nombre + 1), ndi.maximum(carte, morceaux, rangs)
    bons = (tailles >= minimum) & (maxima > fort)
    bons[0] = False
    return bons[morceaux]


def _graphe(masque: np.ndarray, rayons: np.ndarray, clarte: np.ndarray):
    """Points voisins reliés entre eux. Passer loin du centre d'une artère, ou par un point moins clair, coûte plus cher : le chemin suit
    l'axe, et ne saute pas d'une boucle à l'autre quand deux parties d'une même artère se touchent."""
    rang = np.full(masque.shape, -1, np.int64)
    points = np.argwhere(masque)
    rang[tuple(points.T)] = np.arange(len(points))
    r, clair = rayons[tuple(points.T)], clarte[tuple(points.T)]
    lignes, colonnes, couts = [], [], []
    for d in VOISINS:
        la = points + d
        dedans = ((la >= 0) & (la < masque.shape)).all(axis=1)
        i = np.flatnonzero(dedans)
        j = rang[tuple(la[i].T)]
        i, j = i[j >= 0], j[j >= 0]
        lignes.append(i)
        colonnes.append(j)
        couts.append(np.linalg.norm(d) / (0.15 + np.minimum(r[i], r[j])) ** 2 / np.minimum(clair[i], clair[j]) ** PRIX_DU_SOMBRE)
    n = len(points)
    return points, r, coo_matrix((np.concatenate(couts), (np.concatenate(lignes), np.concatenate(colonnes))), shape=(n, n)).tocsr()


def axes(masque: np.ndarray, clarte: np.ndarray, pas_mm: float, racines: np.ndarray, longueur_min_mm: float) -> tuple[list[Branche], np.ndarray]:
    """L'arbre des artères : du point le plus lointain vers la racine, puis encore, tant qu'il reste une branche assez longue.

    Rend les branches, dans des places en points de l'image, et pour chaque branche le rang de sa racine.
    """
    rayons = ndi.distance_transform_edt(masque, sampling=pas_mm)
    points, r, graphe = _graphe(masque, rayons, clarte)
    departs = np.array([int(np.argmin(((points - x) ** 2).sum(axis=1))) for x in racines])
    cout, avant, source = dijkstra(graphe, directed=False, indices=departs, min_only=True, return_predecessors=True)
    # Longueur réelle du chemin jusqu'à la racine, dans l'ordre des coûts : chaque point suit celui d'où il vient.
    longueur = np.zeros(len(points))
    joints = np.isfinite(cout)
    for i in np.argsort(cout):
        if joints[i] and avant[i] >= 0:
            longueur[i] = longueur[avant[i]] + pas_mm * np.linalg.norm(points[i] - points[avant[i]])
    couvert, proprietaire = ~joints, np.full(len(points), -1)
    branches, origines = [], []
    rang_de = np.full(masque.shape, -1, np.int64)
    rang_de[tuple(points.T)] = np.arange(len(points))
    while not couvert.all():
        bout = int(np.argmax(np.where(couvert, -1, longueur)))
        chemin = [bout]
        while avant[chemin[-1]] >= 0 and proprietaire[chemin[-1]] < 0:
            chemin.append(int(avant[chemin[-1]]))
        chemin = np.array(chemin[::-1])
        parent = int(proprietaire[chemin[0]])
        utile = longueur[bout] - longueur[chemin[0]] - (r[chemin[0]] if parent >= 0 else 0)
        garder = utile >= longueur_min_mm
        if garder:
            branches.append(Branche(points[chemin].astype(float), r[chemin], parent))
            origines.append(int(np.flatnonzero(departs == source[bout])[0]))
            libres = chemin[proprietaire[chemin] < 0]
            proprietaire[libres] = len(branches) - 1
        for i in chemin if garder else [bout]:  # ce qui entoure la branche ne donnera pas d'autre branche
            portee = int(np.ceil((1.5 * r[i] + 0.8) / pas_mm))
            bas, haut = np.maximum(points[i] - portee, 0), points[i] + portee + 1
            bloc = rang_de[bas[0]:haut[0], bas[1]:haut[1], bas[2]:haut[2]]
            couvert[bloc[bloc >= 0]] = True
        couvert[chemin] = True
    return branches, np.array(origines, int)


def lisser(branche: Branche, pas_mm: float, etendue_mm: float) -> Branche:
    """Efface les marches de l'image. Les deux bouts ne bougent pas."""
    if len(branche.places) < 3:
        return branche
    s = etendue_mm / pas_mm
    marge = min(len(branche.places) - 1, round(4 * s))
    large = np.pad(branche.places, ((marge, marge), (0, 0)), mode="reflect", reflect_type="odd")
    places = ndi.gaussian_filter1d(large, s, axis=0)[marge:len(large) - marge]
    return Branche(places, ndi.gaussian_filter1d(branche.rayons, 2 * s, mode="nearest"), branche.parent)

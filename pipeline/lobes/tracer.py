"""Trace la limite entre les lobes frontal et pariétal au fond de notre sillon central.

Le sommet des plis est classé devant ou derrière la ligne relevée (lignes.py). Chaque lobe descend ensuite dans les plis :
deux lobes se rejoignent au fond du sillon qui les sépare. Les autres limites restent celles posées par poser.py.
"""
import heapq

import numpy as np
from scipy import ndimage as ndi, sparse as sp
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

from lignes import HAUTEUR_AXE, Lignes
from poser import FRONTAL, PARIETAL

ENVELOPPE_MM = 12.0  # une sphère de ce rayon ne descend pas dans les sillons : elle donne l'enveloppe lisse du cerveau
SOMMET_MM = 4.0  # moins profond : le sommet d'un pli
SOUS_LE_CORTEX_MM = 2.5
PRES_DE_LA_LIGNE_MM = 1.5  # si près de la ligne, c'est le fond du sillon qui décide
PALIER_MM = 0.5
LISSAGE_MM = 2.5
MORCEAU_MIN, MORCEAU_MIN_VOLUME = 250, 600  # un plus petit morceau isolé prend le lobe qui l'entoure
VOISINS = np.array([(i, j, k) for i in (-1, 0, 1) for j in (-1, 0, 1) for k in (-1, 0, 1) if (i, j, k) != (0, 0, 0)])
LONGUEURS = np.linalg.norm(VOISINS, axis=1)


def profondeur(plein: np.ndarray, rayon: float = ENVELOPPE_MM) -> np.ndarray:
    """Distance, en mm, sous l'enveloppe lisse du cerveau : grande au fond d'un sillon."""
    marge = int(rayon) + 2
    large = np.pad(plein, marge)
    gonfle = ndi.distance_transform_edt(~large) <= rayon
    dehors = ndi.distance_transform_edt(gonfle) > rayon
    return ndi.distance_transform_edt(dehors | large)[marge:-marge, marge:-marge, marge:-marge].astype(np.float32)


def surface(plein: np.ndarray, creux: np.ndarray, cortex: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Les points de la surface de la matière blanche situés sous le cortex, et leur profondeur."""
    bord = plein & ~ndi.binary_erosion(plein, ndi.generate_binary_structure(3, 1)) & (ndi.distance_transform_edt(~cortex) <= SOUS_LE_CORTEX_MM)
    return np.argwhere(bord), ndi.gaussian_filter(creux, 0.7)[bord]


def rangs_voisins(points: np.ndarray, forme: tuple[int, ...]) -> np.ndarray:
    """Pour chaque point, le rang de ses 26 voisins sur la surface, ou -1."""
    rangs = np.full(forme, -1)
    rangs[tuple(points.T)] = np.arange(len(points))
    larges = np.pad(rangs, 1, constant_values=-1)
    return np.stack([larges[tuple((points + 1 + v).T)] for v in VOISINS], axis=1)


def inonder(creux: np.ndarray, voisins: np.ndarray, lobes: np.ndarray, surs: np.ndarray) -> np.ndarray:
    """Chaque lobe s'étend depuis ses points sûrs en restant le moins profond possible."""
    sortie, vus, attente, paliers = np.where(surs, lobes, 0), surs.copy(), [], np.floor(creux / PALIER_MM)

    def pousser(i: int, hauteur: float, chemin: float) -> None:
        for j, longueur in zip(voisins[i], LONGUEURS):
            if j >= 0 and not vus[j]:
                heapq.heappush(attente, (max(hauteur, paliers[j]), chemin + longueur, int(j), int(sortie[i])))

    for i in np.flatnonzero(surs & ((voisins >= 0) & ~surs[voisins]).any(axis=1)):
        pousser(i, paliers[i], 0.0)
    while attente:
        hauteur, chemin, i, lobe = heapq.heappop(attente)
        if not vus[i]:
            vus[i], sortie[i] = True, lobe
            pousser(i, hauteur, chemin)
    return np.where(sortie == 0, lobes, sortie)


def lisser(points: np.ndarray, lobes: np.ndarray) -> np.ndarray:
    return np.array([np.bincount(lobes[i]).argmax() for i in cKDTree(points).query_ball_point(points, LISSAGE_MM)])


def sans_morceaux(points: np.ndarray, lobes: np.ndarray, voisins: np.ndarray) -> np.ndarray:
    i, k = np.nonzero(voisins >= 0)
    j = voisins[i, k]
    memes = lobes[i] == lobes[j]
    _, morceaux = connected_components(sp.csr_matrix((np.ones(memes.sum()), (i[memes], j[memes])), (len(points),) * 2), directed=False)
    petits = np.bincount(morceaux)[morceaux] < MORCEAU_MIN
    sortie = lobes.copy()
    sortie[petits] = lobes[~petits][cKDTree(points[~petits]).query(points[petits])[1]]
    return sortie


def dans(contour: np.ndarray, y: np.ndarray, z: np.ndarray) -> np.ndarray:
    dedans = np.zeros(len(y), bool)
    for (y1, z1), (y2, z2) in zip(contour, np.roll(contour, -1, axis=0)):
        if z1 != z2:
            dedans ^= ((z1 > z) != (z2 > z)) & (y < (y2 - y1) * (z - z1) / (z2 - z1) + y1)
    return dedans


def distance_a(ligne: np.ndarray, points: np.ndarray) -> np.ndarray:
    distances = []
    for a, b in zip(ligne[:-1], ligne[1:]):
        t = np.clip(((points - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        distances.append(np.linalg.norm(points - a - t[:, None] * (b - a), axis=1))
    return np.min(distances, axis=0)


def dehors(plein: np.ndarray, points: np.ndarray) -> np.ndarray:
    """Le côté vers lequel la surface est tournée."""
    pente = np.stack(np.gradient(ndi.gaussian_filter(plein.astype(np.float32), 1.5)))[:, *points.T]
    return -pente / (np.linalg.norm(pente, axis=0) + 1e-6)


def classer(points: np.ndarray, creux: np.ndarray, lobes: np.ndarray, lignes: Lignes, vers: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Devant la ligne : frontal ; derrière : pariétal. Rend aussi les points dont on est sûr."""
    ecart, y, z = (points[:, 0] - lignes.milieu_x) * lignes.sens, points[:, 1].astype(float), points[:, 2].astype(float)
    angle = np.degrees(np.arctan2(z - HAUTEUR_AXE, ecart))
    central, interne = np.array(lignes.central, float), np.array(lignes.interne, float)
    y_central = np.interp(angle, central[:, 1], central[:, 0])
    face_interne = ((-lignes.sens * vers[0] > 0.6) & (ecart < 0)) | ((ecart < -3) & (z < 84))
    devant = np.where(face_interne, dans(np.vstack([interne, (220, -20), (220, 118)]), y, z), y > y_central)
    loin = np.where(face_interne, distance_a(interne, np.stack([y, z], axis=1)), np.abs(y - y_central)) > PRES_DE_LA_LIGNE_MM
    concernes = np.isin(lobes, (FRONTAL, PARIETAL))
    surs = ~concernes | (loin & ((creux < SOMMET_MM) | (face_interne & (z < 80))))
    return np.where(concernes, np.where(devant, FRONTAL, PARIETAL), lobes), surs


def tracer(blanche: np.ndarray, cortex: np.ndarray, lobes: np.ndarray, lignes: Lignes) -> np.ndarray:
    """Les lobes d'un hémisphère, avec la limite frontal/pariétal au fond du sillon central."""
    plein = ndi.binary_fill_holes(blanche)
    points, creux = surface(plein, profondeur(plein), cortex)
    connus = np.argwhere(cortex & (lobes > 0))
    depart = lobes[tuple(connus[cKDTree(connus).query(points)[1]].T)].astype(int)
    classes, surs = classer(points, creux, depart, lignes, dehors(plein, points))
    voisins = rangs_voisins(points, cortex.shape)
    fin = sans_morceaux(points, lisser(points, inonder(creux, voisins, classes, surs)), voisins)
    tous, sortie = np.argwhere(cortex), np.zeros_like(lobes)
    sortie[tuple(tous.T)] = fin[cKDTree(points).query(tous)[1]]
    return reprendre_isoles(sortie, cortex)


def reprendre_isoles(lobes: np.ndarray, cortex: np.ndarray) -> np.ndarray:
    petits = np.zeros(cortex.shape, bool)
    for lobe in np.unique(lobes[lobes > 0]):
        morceaux, _ = ndi.label((lobes == lobe) & cortex, np.ones((3, 3, 3)))
        petits |= (np.bincount(morceaux.ravel())[morceaux] < MORCEAU_MIN_VOLUME) & (morceaux > 0)
    proches = ndi.distance_transform_edt(~(cortex & ~petits), return_distances=False, return_indices=True)
    return np.where(petits, lobes[tuple(proches)], lobes)

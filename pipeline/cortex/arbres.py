"""Réunit les morceaux d'un neurone retracé, mesure la distance de chaque point au corps cellulaire, et garde les branches utiles.

Calculs purs. Longueurs en micromètres.
"""
from dataclasses import dataclass

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

MORCEAU_MIN = 15.0  # un morceau isolé plus court ne dit rien de la forme du neurone
PONT_VISIBLE = 3.0  # au-delà, l'espace entre deux morceaux reste vide : le tracé manque
CORPS_MIN = 5.0  # un centre publié sert s'il tombe à moins de deux rayons du point le plus large


@dataclass(frozen=True)
class Arbre:
    points: np.ndarray
    rayons: np.ndarray
    parent: np.ndarray  # rang du point précédent en venant du corps cellulaire ; -1 au départ
    chemin: np.ndarray  # distance au corps cellulaire, le long du neurone
    pont: np.ndarray  # vrai si le trait qui mène à ce point enjambe un trou du tracé
    centre: np.ndarray
    rayon: float


def longueur(points, avant):
    suite = avant >= 0
    return float(np.linalg.norm(points[suite] - points[avant[suite]], axis=1).sum())


def reunir(morceaux):
    """Rattache chaque morceau au plus proche, de proche en proche, à partir du morceau du corps cellulaire."""
    premier = max(range(len(morceaux)), key=lambda i: morceaux[i][1].max())
    gardes = [morceaux[premier], *(m for i, m in enumerate(morceaux) if i != premier and longueur(m[0], m[2]) >= MORCEAU_MIN)]
    departs = np.cumsum([0, *(len(m[0]) for m in gardes)])
    points, rayons = np.vstack([m[0] for m in gardes]), np.concatenate([m[1] for m in gardes])
    avant = np.concatenate([np.where(m[2] < 0, -1, m[2] + d) for m, d in zip(gardes, departs)])
    grilles = [np.arange(d, f, max(1, (f - d) // 4000)) for d, f in zip(departs[:-1], departs[1:])]  # quelques milliers de points suffisent pour trouver le contact
    mieux = np.full((len(gardes), 3), np.inf)
    ponts, reunis = [], 0
    restants = set(range(1, len(gardes)))
    while restants:
        arbre = cKDTree(points[grilles[reunis]])
        for i in restants:
            ecarts, rangs = arbre.query(points[grilles[i]], distance_upper_bound=mieux[i, 0])
            if ecarts.min() < mieux[i, 0]:
                k = int(ecarts.argmin())
                mieux[i] = ecarts[k], grilles[reunis][rangs[k]], grilles[i][k]
        reunis = min(restants, key=lambda i: mieux[i, 0])
        restants.remove(reunis)
        ponts.append((int(mieux[reunis, 1]), int(mieux[reunis, 2])))
    return points, rayons, avant, np.array(ponts, int).reshape(-1, 2), departs[1]


def enraciner(morceaux, centres, tailles):
    """L'arbre entier, tourné vers son corps cellulaire. « centres » : les corps cellulaires publiés."""
    points, rayons, avant, ponts, fin_du_premier = reunir(morceaux)
    large = int(rayons[:fin_du_premier].argmax())
    ecarts = np.linalg.norm(centres - points[large], axis=1)
    proche = int(np.where(tailles > CORPS_MIN, ecarts, np.inf).argmin())
    connu = ecarts[proche] < 2 * tailles[proche]
    centre, rayon = (centres[proche], float(tailles[proche])) if connu else (points[large], float(rayons[large]))
    racine = int(np.linalg.norm(points[:fin_du_premier] - centre, axis=1).argmin())
    fils = np.flatnonzero(avant >= 0)
    a, b = np.concatenate([fils, ponts[:, 0]]), np.concatenate([avant[fils], ponts[:, 1]])
    poids = np.maximum(np.linalg.norm(points[a] - points[b], axis=1), 1e-6)
    graphe = coo_matrix((poids, (a, b)), shape=(len(points),) * 2).tocsr()
    chemin, parent = dijkstra(graphe, directed=False, indices=racine, return_predecessors=True)
    trous = {tuple(sorted(p)) for p in ponts.tolist() if np.linalg.norm(points[p[0]] - points[p[1]]) > PONT_VISIBLE}
    pont = np.zeros(len(points), bool)
    for u, v in trous:
        pont[u if parent[u] == v else v] = True
    return Arbre(points, rayons, np.where(parent < 0, -1, parent), chemin, pont, centre, rayon)


def elaguer(arbre, minimum):
    """Rangs gardés : une pousse plus courte que « minimum » disparaît, sauf si c'est le bout d'une branche."""
    ordre = np.argsort(arbre.chemin)
    parent, chemin = arbre.parent.tolist(), arbre.chemin.tolist()
    plus_loin, meilleur = chemin.copy(), [-1] * len(parent)
    for i in reversed(ordre.tolist()):
        p = parent[i]
        if p >= 0 and (meilleur[p] < 0 or plus_loin[i] > plus_loin[p]):
            plus_loin[p], meilleur[p] = max(plus_loin[i], plus_loin[p]), i
    garde = [False] * len(parent)
    for i in ordre.tolist():
        p = parent[i]
        garde[i] = p < 0 or (garde[p] and (meilleur[p] == i or plus_loin[i] - chemin[p] >= minimum))
    return np.array(garde)


def branches(arbre, garde):
    """Suites de rangs, d'une bifurcation à la suivante ; un trou du tracé coupe la suite."""
    parent = arbre.parent
    enfants = np.bincount(parent[garde & (parent >= 0)], minlength=len(parent))
    coupe = np.zeros(len(parent), bool)
    coupe[parent[garde & arbre.pont]] = True
    dans_le_corps = np.linalg.norm(arbre.points - arbre.centre, axis=1) < arbre.rayon * 0.8
    suites = []
    for fin in np.flatnonzero(garde & ((enfants != 1) | coupe) & (parent >= 0)):
        suite = [fin]
        while not arbre.pont[suite[-1]] and parent[suite[-1]] >= 0 and not dans_le_corps[suite[-1]]:
            suite.append(parent[suite[-1]])
            if enfants[suite[-1]] != 1 or coupe[suite[-1]]:
                break
        if len(suite) > 1:
            suites.append(np.array(suite[::-1]))
    return suites


def adoucir(points, passes=6, ecart_max=0.7):
    """Efface les marches du relevé. Les deux bouts ne bougent pas, le reste à peine."""
    lisse = points.copy()
    for _ in range(passes):
        lisse[1:-1] = (lisse[:-2] + 2 * lisse[1:-1] + lisse[2:]) / 4
    ecart = lisse - points
    return points + ecart * np.minimum(1, ecart_max / np.maximum(np.linalg.norm(ecart, axis=1, keepdims=True), 1e-9))

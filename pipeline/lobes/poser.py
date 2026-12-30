"""Pose les régions du cortex d'une autre personne (AOMIC) sur le nôtre : une première version des lobes, à quelques millimètres près."""
import numpy as np
from scipy.spatial import cKDTree

FRONTAL, PARIETAL, TEMPORAL, OCCIPITAL, INSULA = 1, 2, 3, 4, 5
# Les régions de FreeSurfer (reste de la division par 1000) rangées par lobe, selon la liste publiée par FreeSurfer.
REGIONS = {
    FRONTAL: (2, 3, 12, 14, 17, 18, 19, 20, 24, 26, 27, 28, 32),
    PARIETAL: (8, 10, 22, 23, 25, 29, 31),
    TEMPORAL: (1, 6, 7, 9, 15, 16, 30, 33, 34),
    OCCIPITAL: (5, 11, 13, 21),
    INSULA: (35,),
}
VOTANTS = 7


def en_lobes(regions: np.ndarray) -> np.ndarray:
    lobes = np.zeros(regions.shape, np.int16)
    for lobe, siennes in REGIONS.items():
        lobes[np.isin(regions % 1000, siennes)] = lobe
    return lobes


def voter(places: np.ndarray, regions: np.ndarray, points: np.ndarray) -> np.ndarray:
    """La région de chaque point : celle des sept voisins les plus proches, les plus proches comptant davantage."""
    distances, rangs = cKDTree(places).query(points, k=VOTANTS)
    voisines = regions[rangs]
    voix = np.stack([((voisines == voisines[:, j:j + 1]) / (distances + 0.5)).sum(axis=1) for j in range(VOTANTS)], axis=1)
    return voisines[np.arange(len(points)), voix.argmax(axis=1)]

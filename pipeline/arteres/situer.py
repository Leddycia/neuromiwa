"""Mettre l'angiographie dans le même repère que l'image d'ensemble de la même personne, et découper les deux en régions."""
from pathlib import Path

import nibabel as nib
import numpy as np
from nibabel.processing import resample_to_output
from scipy import ndimage as ndi, optimize as op
from scipy.spatial.transform import Rotation

import pieces as p
import reseau
from caler import _rigide, appliquer

NIVEAUX = 32
# Structures profondes, entières dans les deux images : elles donnent le point de départ du calage.
REPERES = (12, 51, 17, 53, 28, 60, 16, 14)


def en_points_de(image: nib.Nifti1Image, pas_mm: float, ordre: int) -> tuple[np.ndarray, np.ndarray]:
    droite = nib.as_closest_canonical(image)
    droite = nib.Nifti1Image(droite.get_fdata(dtype=np.float32), droite.affine)
    refaite = resample_to_output(droite, (pas_mm,) * 3, order=ordre)
    return np.clip(refaite.get_fdata(dtype=np.float32), 0, None), refaite.affine


def regions(image: Path, poids: Path, garde: Path) -> dict[str, np.ndarray]:
    """Régions trouvées par SynthSeg, à 1 mm. Le calcul dure de 30 secondes à 2 minutes : son résultat est gardé."""
    if not garde.exists():
        un_mm, affine = en_points_de(nib.load(image), 1.0, 1)
        reduite = p.reduire(un_mm, 1)
        cartes = p.nettoyer(reseau.probabilites_symetriques(reseau.lire_poids(poids), reduite.image), reduite)
        garde.parent.mkdir(exist_ok=True)
        np.savez_compressed(garde, cartes=np.round(np.clip(cartes, 0, 1) * 255).astype(np.uint8), affine=affine, image=un_mm)
    with np.load(garde) as lu:
        return {nom: lu[nom] for nom in lu.files}


def _centres(vue: dict[str, np.ndarray]) -> np.ndarray:
    return appliquer(vue["affine"], np.array([ndi.center_of_mass(vue["cartes"][reseau.ETIQUETTES.index(e)]) for e in REPERES]))


def _classes(valeurs: np.ndarray, clairs: np.ndarray) -> np.ndarray:
    return np.digitize(valeurs, np.percentile(clairs, np.linspace(0, 100, NIVEAUX + 1)[1:-1]))


def caler(mobile: dict[str, np.ndarray], fixe: dict[str, np.ndarray]) -> tuple[np.ndarray, dict[str, float]]:
    """Rotation et glissement de l'angiographie vers l'image d'ensemble, par information mutuelle : les deux images n'ont pas les mêmes contrastes."""
    eux, nous = _centres(mobile), _centres(fixe)
    tour, _ = Rotation.align_vectors(nous - nous.mean(axis=0), eux - eux.mean(axis=0))
    points = np.argwhere(np.ones([n // 3 for n in mobile["image"].shape])) * 3 + 1
    valeurs = ndi.gaussian_filter(mobile["image"], 1)[tuple(points.T)]
    dedans = valeurs > np.percentile(valeurs, 25)  # l'air autour de la tête ne dit rien
    places, classes = appliquer(mobile["affine"], points[dedans]), _classes(valeurs[dedans], valeurs[dedans])
    centre, flou, inverse = places.mean(axis=0), ndi.gaussian_filter(fixe["image"], 1), np.linalg.inv(fixe["affine"])
    clairs = fixe["image"][fixe["image"] > np.percentile(fixe["image"], 50)]

    def ecart(q):
        la = ndi.map_coordinates(flou, appliquer(inverse, appliquer(_rigide(q, centre), places)).T, order=1)
        h = np.histogram2d(classes, _classes(la, clairs), bins=NIVEAUX, range=((0, NIVEAUX), (0, NIVEAUX)))[0] / len(classes)
        seuls = h.sum(axis=1)[:, None] * h.sum(axis=0)[None]
        plein = h > 0
        return -float((h[plein] * np.log(h[plein] / seuls[plein])).sum())

    depart = np.concatenate([tour.as_euler("xyz", degrees=True), tour.apply(centre - eux.mean(axis=0)) + nous.mean(axis=0) - centre])
    trouve = op.minimize(ecart, depart, method="Powell", options={"xtol": 0.02, "ftol": 1e-5})
    m = _rigide(trouve.x, centre)
    entre_methodes = np.linalg.norm(appliquer(_rigide(depart, centre), eux) - appliquer(m, eux), axis=1).max()
    ecarts = np.linalg.norm(appliquer(m, eux) - nous, axis=1)
    return m, {"entre_les_deux_methodes_mm": round(float(entre_methodes), 1), "ecart_des_structures_mm": round(float(np.median(ecarts)), 1)}

"""Superposer deux images : celle des fibres sur l'anatomie de la même personne, puis cette personne sur notre cerveau."""
import numpy as np
import torch
import torch.nn.functional as F
from scipy import ndimage as ndi, optimize as op
from scipy.spatial.transform import Rotation

LISSAGE_BLANCHE = 0.8  # en points : la carte des fibres est deux fois moins fine que l'anatomie
FA_PLAFOND = 0.6


def appliquer(matrice: np.ndarray, places: np.ndarray) -> np.ndarray:
    return places @ matrice[:3, :3].T + matrice[:3, 3]


def _rigide(p: np.ndarray, centre: np.ndarray) -> np.ndarray:
    m = np.eye(4)
    m[:3, :3] = Rotation.from_euler("xyz", p[:3], degrees=True).as_matrix()
    m[:3, 3] = centre + p[3:] - m[:3, :3] @ centre
    return m


def caler_rigide(fa: np.ndarray, masque: np.ndarray, vers_mm: np.ndarray, blanche: np.ndarray, blanche_mm: np.ndarray) -> tuple[np.ndarray, float, float]:
    """Rotation et glissement qui posent la carte des fibres sur la matière blanche. Rend aussi la ressemblance avant et après."""
    flou, inverse = ndi.gaussian_filter(blanche.astype(np.float32), LISSAGE_BLANCHE), np.linalg.inv(blanche_mm)
    points = np.argwhere(ndi.binary_erosion(masque, iterations=2))
    force, places = np.minimum(fa[tuple(points.T)], FA_PLAFOND), appliquer(vers_mm, points)
    centre = places.mean(axis=0)

    def ecart(p):
        la = ndi.map_coordinates(flou, appliquer(inverse, appliquer(_rigide(p, centre), places)).T, order=1)
        return -np.corrcoef(la, force)[0, 1]

    avant = -ecart(np.zeros(6))
    trouve = op.minimize(ecart, np.zeros(6), method="Powell", options={"xtol": 0.02, "ftol": 1e-5})
    return _rigide(trouve.x, centre), float(avant), float(-trouve.fun)


# Les structures présentes dans les deux cartes, par groupes. Le cortex se plie différemment chez chacun : seule sa place d'ensemble sert.
GROUPES = ((2,), (41,), (3,), (42,), (4, 5), (43, 44), (7, 8), (46, 47), (10,), (49,), (11, 26), (50, 58), (12,), (51,), (13,), (52,),
           (14,), (15,), (16,), (17,), (53,), (18,), (54,), (28,), (60,))
PAS_CHAMP_MM = 2.0
MARGE_MM = 12.0
ETAPES = ((4.0, 12.0, 50), (4.0, 8.0, 50), (2.0, 7.0, 20))  # taille des points, lissage du déplacement (mm) et nombre de tours


def en_synthseg(regions: np.ndarray, gauche: np.ndarray) -> np.ndarray:
    """Ramène les régions de FreeSurfer à celles de SynthSeg : le cortex en un bloc par côté, le corps calleux dans la matière blanche."""
    simple = np.where(regions >= 2000, 42, np.where(regions >= 1000, 3, regions))
    calleux = np.isin(regions, (251, 252, 253, 254, 255, 77, 85))
    return np.where(calleux, np.where(gauche, 2, 41), simple)


def affine_des_centres(depart: np.ndarray, arrivee: np.ndarray, poids: np.ndarray) -> np.ndarray:
    """Agrandissement, rotation et glissement qui amènent au mieux les centres de structures les uns sur les autres."""
    racine = np.sqrt(poids)[:, None]
    x = np.linalg.lstsq(np.column_stack([depart, np.ones(len(depart))]) * racine, arrivee * racine, rcond=None)[0]
    m = np.eye(4)
    m[:3] = x.T
    return m


def _flou(x: torch.Tensor, points: float) -> torch.Tensor:
    """Lissage de chaque carte, axe par axe."""
    rayon = max(1, int(round(3 * points)))
    noyau = torch.exp(-0.5 * (torch.arange(-rayon, rayon + 1) / points) ** 2)
    noyau, cartes = noyau / noyau.sum(), x[:, None]
    for axe in range(3):
        forme, marge = [1, 1, 1, 1, 1], [0, 0, 0]
        forme[2 + axe], marge[axe] = len(noyau), rayon
        cartes = F.conv3d(cartes, noyau.view(forme), padding=marge)
    return cartes[:, 0]


def deformer(fixes: np.ndarray, mobiles: np.ndarray, pas_mm: float) -> np.ndarray:
    """Déplacement doux, en mm, qui amène les cartes fixes sur les cartes mobiles (une carte par groupe de structures)."""
    fixes, mobiles = torch.from_numpy(fixes)[None], torch.from_numpy(mobiles)[None]
    u = torch.zeros((1, 3, 2, 2, 2))
    for pas, lissage, tours in ETAPES:
        n = [max(8, round(c * pas_mm / pas)) for c in fixes.shape[2:]]
        f, m = (_flou(F.interpolate(c, n, mode="trilinear", align_corners=True)[0], 0.8) for c in (fixes, mobiles))
        tailles = torch.tensor([(c - 1) * pas_mm / (k - 1) for c, k in zip(fixes.shape[2:], n)])  # taille réelle des points, axe par axe
        u = F.interpolate(u, n, mode="trilinear", align_corners=True)
        pentes = torch.stack(torch.gradient(m, dim=(1, 2, 3)), dim=1)  # cartes, axes, places
        images = torch.cat([m[:, None], pentes], dim=1).flatten(0, 1)[None]
        grille = torch.stack(torch.meshgrid(*[torch.arange(k, dtype=torch.float32) for k in n], indexing="ij"))
        cotes = torch.tensor(n, dtype=torch.float32) - 1
        for _ in range(tours):
            places = grille + u[0] / tailles.view(3, 1, 1, 1)
            repere = (2 * places / cotes.view(3, 1, 1, 1) - 1).flip(0).permute(1, 2, 3, 0)[None]
            la = F.grid_sample(images, repere, mode="bilinear", padding_mode="border", align_corners=True)[0].view(len(m), 4, *n)
            ecart, pente = f - la[:, 0], la[:, 1:]
            force = (ecart[:, None] * pente).sum(dim=0) / ((pente**2).sum(dim=(0, 1)) + 0.25 * (ecart**2).sum(dim=0) + 1e-3)
            u = _flou(u[0] + force * tailles.view(3, 1, 1, 1), lissage / pas / 2.5)[None]
    return F.interpolate(u, tuple(fixes.shape[2:]), mode="trilinear", align_corners=True)[0].numpy()


def ressemblance(a: np.ndarray, b: np.ndarray) -> float:
    """Part commune de deux volumes (indice de Dice) : 1 s'ils se superposent, 0 s'ils ne se touchent pas."""
    return float(2 * np.minimum(a, b).sum() / max(a.sum() + b.sum(), 1e-9))


def par_groupes(cartes: np.ndarray, etiquettes: tuple[int, ...]) -> list[np.ndarray]:
    """Les cartes de SynthSeg, réunies par groupes de structures."""
    return [sum(cartes[etiquettes.index(e)] for e in g) for g in GROUPES]


def _poser(carte: np.ndarray, vers_points: np.ndarray, places: np.ndarray, forme) -> np.ndarray:
    return ndi.map_coordinates(ndi.gaussian_filter(carte, 0.7), appliquer(vers_points, places).T, order=1).reshape(forme)


def superposer(eux: list[np.ndarray], eux_mm: np.ndarray, nous: list[np.ndarray], nous_mm: np.ndarray):
    """Rend la fonction qui amène un point de cette personne dans notre cerveau, et les contrôles du calage."""
    def centre(carte, affine):
        return appliquer(affine, np.array([ndi.center_of_mass(carte)]))[0]
    affine = affine_des_centres(np.array([centre(v, eux_mm) for v in eux]), np.array([centre(v, nous_mm) for v in nous]),
                                np.array([v.sum() for v in eux]) ** (1 / 3))
    pas = PAS_CHAMP_MM
    grille = np.diag([pas, pas, pas, 1.0])
    grille[:3, 3] = nous_mm[:3, 3] - MARGE_MM
    forme = tuple(int(np.ceil((n + 2 * MARGE_MM) / pas)) for n in nous[0].shape)
    places = appliquer(grille, np.indices(forme).reshape(3, -1).T)
    fixes = np.stack([_poser(v, np.linalg.inv(eux_mm), appliquer(np.linalg.inv(affine), places), forme) for v in eux])
    mobiles = np.stack([_poser(v, np.linalg.inv(nous_mm), places, forme) for v in nous])
    u, inverse = deformer(fixes, mobiles, pas), np.linalg.inv(grille)
    la = np.indices(forme) + u / pas
    accord = {str(g[0]): round(ressemblance(x, ndi.map_coordinates(m, la, order=1)), 2) for g, x, m in zip(GROUPES, fixes, mobiles)}
    pentes = np.stack([np.stack(np.gradient(axe, pas)) for axe in u]) + np.eye(3)[:, :, None, None, None]
    volumes = np.linalg.det(np.moveaxis(pentes, (0, 1), (-2, -1)))[fixes.sum(axis=0) > 0.5]
    controles = {"superposition": accord, "volume_local": [round(float(v), 2) for v in np.percentile(volumes, [0, 1, 50, 99, 100])]}

    def aller(points):
        p = appliquer(affine, points.reshape(-1, 3))
        q = appliquer(inverse, p).T
        return (p + np.column_stack([ndi.map_coordinates(axe, q, order=1, mode="nearest") for axe in u])).reshape(points.shape)
    return aller, controles

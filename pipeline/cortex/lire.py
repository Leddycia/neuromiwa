"""Lit les trois fichiers de H01 : corps cellulaires, couches, neurones retracés. Longueurs en micromètres.

H01 compte x vers la droite, y vers le bas et z vers le fond. Le site montre la surface du cerveau en haut.
"""
import gzip
import json
import zipfile
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

DOSSIER = Path(__file__).resolve().parents[2] / "assets-raw/h01-cortex"
PAS_NEURONES = np.array([0.032, 0.032, 0.033])  # 32 nm à plat, 33 nm d'une tranche à l'autre
PAS_CARTE = 2.0  # micromètres par point, pour savoir dans quelle couche on est
COUCHES = 7  # six couches, puis la substance blanche


def index(octets, bits):
    """Où commence et finit chaque bloc d'un fichier « sharded »."""
    base, table = 16 << bits, np.frombuffer(octets[:16 << bits], "<u8").reshape(-1, 2).astype(int)
    blocs = {}
    for de, a in table[table[:, 0] != table[:, 1]]:
        ids, ecarts, tailles = np.frombuffer(gzip.decompress(octets[base + de:base + a]), "<u8").reshape(3, -1).astype(np.int64)
        fins = np.cumsum(ecarts + tailles)
        blocs |= {int(i): (base + int(f - t), base + int(f)) for i, f, t in zip(np.cumsum(ids), fins, tailles)}
    return blocs


def morton(place, grille):
    code, rang = 0, 0
    for bit in range(max(int(g - 1).bit_length() for g in grille)):
        for axe in range(3):
            if (1 << bit) < grille[axe]:
                code |= ((place[axe] >> bit) & 1) << rang
                rang += 1
    return code


def volume(octets, echelle):
    """Le numéro de la cellule en chaque point ; 0 hors d'un corps cellulaire."""
    taille, bloc = echelle["size"], echelle["chunk_sizes"][0]
    grille = [-(-t // b) for t, b in zip(taille, bloc)]
    blocs, rendu = index(octets, echelle["sharding"]["minishard_bits"]), np.zeros(taille, np.uint64)
    for case in np.ndindex(*grille):
        if (cle := morton(case, grille)) not in blocs:
            continue
        de, a = blocs[cle]
        coin = [c * b for c, b in zip(case, bloc)]
        forme = [min(b, t - o) for b, t, o in zip(bloc, taille, coin)]
        rendu[tuple(slice(o, o + f) for o, f in zip(coin, forme))] = np.frombuffer(gzip.decompress(octets[de:a]), "<u8").reshape(forme, order="F")
    return rendu


def corps_cellulaires(dossier=DOSSIER):
    """Centre et rayon de chaque corps cellulaire. Rayon : celui d'une boule de même volume."""
    echelles = json.loads((dossier / "descriptions/cell_bodies_info.json").read_text())["scales"]
    echelle = next(e for e in echelles if e["key"] == "4096.0x4096.0x4224.0")
    cellules, pas = volume((dossier / "cell_bodies-0.shard").read_bytes(), echelle), np.array(echelle["resolution"]) / 1000
    noms, rangs, nombres = np.unique(cellules[cellules > 0], return_inverse=True, return_counts=True)
    places = np.argwhere(cellules > 0)
    centres = np.column_stack([np.bincount(rangs, places[:, k]) for k in range(3)]) / nombres[:, None]
    return (centres + 0.5) * pas, (3 * nombres * pas.prod() / (4 * np.pi)) ** (1 / 3)


def carte_des_couches(dossier=DOSSIER):
    """Les couches vues de face. Leurs limites sont les mêmes dans toute l'épaisseur du fragment."""
    couches = json.loads((dossier / "derive/couches.json").read_text())
    points = [np.array(c["points"]).reshape(-1, 3) for c in couches]
    large, haut = np.ceil(np.vstack(points)[:, :2].max(axis=0) / PAS_CARTE).astype(int) + 1
    image = Image.new("L", (int(large), int(haut)), 0)
    dessin = ImageDraw.Draw(image)
    for rang, (couche, p) in enumerate(zip(couches, points), 1):
        coins = p[np.array(couche["faces"]).reshape(-1, 3)]
        normales = np.cross(coins[:, 1] - coins[:, 0], coins[:, 2] - coins[:, 0])
        for t in coins[np.abs(normales[:, 2]) > 0.7 * np.linalg.norm(normales, axis=1)]:
            dessin.polygon([tuple(c[:2] / PAS_CARTE) for c in t], fill=rang)
    carte = np.array(image)
    vides = carte == 0  # les rares points entre deux triangles prennent la couche voisine
    dedans = ndimage.binary_closing(~vides, iterations=2)
    voisins = ndimage.distance_transform_edt(vides, return_distances=False, return_indices=True)
    return np.where(dedans, carte[tuple(voisins)], 0)


def couche_de(carte, points):
    """1 à 6 : la couche ; 7 : la substance blanche ; 0 : hors du fragment."""
    x, y = (points[:, :2] / PAS_CARTE).astype(int).T
    dans = (x >= 0) & (y >= 0) & (y < carte.shape[0]) & (x < carte.shape[1])
    rendu = np.zeros(len(points), int)
    rendu[dans] = carte[y[dans], x[dans]]
    return rendu


@dataclass(frozen=True)
class Repere:
    """Du repère de H01 à celui du site : la surface en haut, le milieu du fragment au centre."""

    rotation: np.ndarray
    centre: np.ndarray

    def poser(self, points):
        return points @ self.rotation.T - self.centre


def reperer(carte, epaisseur):
    lieux = [np.argwhere(carte == rang)[:, ::-1].mean(axis=0) * PAS_CARTE for rang in (COUCHES, 1)]
    vers_le_haut = (lieux[1] - lieux[0]) / np.linalg.norm(lieux[1] - lieux[0])
    a, b = vers_le_haut[0], -vers_le_haut[1]  # y va vers le bas dans H01
    rotation = np.array([[b, -a, 0], [a, b, 0], [0, 0, 1.0]]) @ np.diag([1.0, -1, -1])  # un demi-tour, puis la rotation : rien n'est inversé
    bords = np.argwhere(carte > 0)[:, ::-1] * PAS_CARTE
    poses = np.column_stack([bords, np.zeros(len(bords))]) @ rotation.T
    centre = (poses.min(axis=0) + poses.max(axis=0)) / 2
    return Repere(rotation, np.array([centre[0], centre[1], -epaisseur / 2]))


def neurones(dossier=DOSSIER):
    """Pour chaque neurone vérifié : ses morceaux, chacun avec points, rayons et rang du point précédent (-1 au départ)."""
    rendu = {}
    with zipfile.ZipFile(dossier / "104_proofread_neurons_swc.zip") as archive:
        for nom in sorted(archive.namelist()):
            valeurs = np.array(archive.read(nom).split(), float).reshape(-1, 7)
            ids = valeurs[:, 0].astype(int)
            ordre = np.argsort(ids)
            avant = valeurs[:, 6].astype(int)
            rang = ordre[np.searchsorted(ids, np.maximum(avant, 0), sorter=ordre).clip(max=len(ids) - 1)]
            if (ids[rang] != avant)[avant >= 0].any():
                raise ValueError(f"Morceau incohérent : {nom}")
            rendu.setdefault(nom.split(".")[0], []).append((valeurs[:, 2:5] * PAS_NEURONES, valeurs[:, 5] / 1000, np.where(avant < 0, -1, rang)))
    return rendu

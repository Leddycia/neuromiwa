"""Les trois protéines du site, posées dans la membrane, et les atomes du filtre à potassium.

Usage : python canaux.py <dossier des .cif.gz> <formes.npz> <filtre.json>
La forme vient de la Protein Data Bank. Leur voisinage, leur place exacte dans la membrane, les ions et l'ouverture sont dessinés.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage

import atomes as at

UNITE = 100.0  # Å : une unité de la scène vaut 10 nm
FILTRE_SODIUM = [384, 942, 1422, 1714]  # l'anneau DEKA, un résidu par domaine
BAS_SODIUM = [420, 978, 1470, 1770]  # le bas des quatre hélices S6, du côté de la cellule
POCHE_GLUTAMATE = [518, 689, 690]  # les résidus de GluN2A qui tiennent le glutamate
FILTRE_POTASSIUM = ("THR", "VAL", "GLY", "TYR", "GLY")
PAS, PAS_CREUX = 1.0, 2.5  # Å, finesse des grilles : la forme, puis les creux
RAYON, NETTETE = 1.9, 1.35  # Å : une bille douce par atome


def orienter(structure, haut, bas, dehors):
    """Debout, avec le résidu ou le domaine « dehors » en haut."""
    if (dehors - (haut + bas) / 2) @ (haut - bas) < 0:
        haut, bas = bas, haut
    return at.redresser(structure, haut, bas)


def sodium(dossier):
    brut = at.lire(dossier / "6J8E.cif.gz")
    toxine = brut.chaines == "D"  # le venin de cône ajouté pour l'étude : il n'est pas dans le cerveau
    brut = brut.garder(~toxine)
    haut, bas = at.centre_de(brut, "A", FILTRE_SODIUM), at.centre_de(brut, "A", BAS_SODIUM)
    return orienter(brut, haut, bas, brut.places[brut.chaines == "C"].mean(axis=0))


def potassium(dossier):
    brut = at.lire(dossier / "9O10.cif.gz")
    premier = at.chercher(brut, "A", FILTRE_POTASSIUM)
    haut, bas = at.axe_de_symetrie(brut, ["ABCD"])
    return orienter(brut, haut, bas, at.centre_de(brut, "A", [premier + 4]) - at.centre_de(brut, "A", [premier]) + (haut + bas) / 2), premier


def nmda(dossier):
    brut = at.lire(dossier / "7EOS.cif.gz")
    haut, bas = at.axe_de_symetrie(brut, ["AC", "BD"])
    return orienter(brut, haut, bas, brut.places[brut.numeros < 390].mean(axis=0))


def teintes(structure, nom):
    """Une nuance par sous-unité, ou par domaine pour le canal sodium, fait d'une seule longue chaîne."""
    if nom == "sodium":
        domaine = np.digitize(structure.numeros, [740, 1190, 1500]) / 3
        return np.where(structure.chaines == "C", 0.5, domaine)
    return np.array([{"A": 0.0, "B": 1.0, "C": 0.0, "D": 1.0}[c] for c in structure.chaines])


def filtre(structure, premier):
    """Les atomes du filtre, et les quatre places des ions, chacune entre deux étages d'oxygènes."""
    choix = (structure.numeros >= premier) & (structure.numeros <= premier + 4)
    morceau = structure.garder(choix)
    etages = [morceau.places[(morceau.numeros == premier) & (morceau.noms == "OG1")][:, 1].mean()]
    etages += [morceau.places[(morceau.numeros == premier + i) & (morceau.noms == "O")][:, 1].mean() for i in range(4)]
    sites = [(a + b) / 2 for a, b in zip(etages, etages[1:])]
    return morceau, sites


def poches(structure):
    """Où se fixe le glutamate, sur les deux sous-unités GluN2A : distance à l'axe et hauteur."""
    centres = [at.centre_de(structure, c, POCHE_GLUTAMATE) for c in "AC"]
    for c, centre in zip("AC", centres):
        choix = (structure.chaines == c) & (structure.noms == "CA") & np.isin(structure.numeros, POCHE_GLUTAMATE)
        if np.linalg.norm(structure.places[choix] - centre, axis=1).max() > 9:
            raise ValueError("la poche du glutamate n'est pas là où on l'attend")
    return [[round(float(np.hypot(c[0], c[2])) / UNITE, 4), round(float(c[1]) / UNITE, 4)] for c in centres]


def densite(places, rayon, nettete, pas):
    """Somme de billes douces sur une grille, et le coin de cette grille."""
    portee = int(np.ceil(rayon * np.sqrt(1 + 5 / nettete) / pas))
    marge = (portee + 2) * pas
    coin = np.floor(places.min(axis=0)) - marge
    forme = np.ceil((places.max(axis=0) + marge - coin) / pas).astype(int) + 1
    grille = np.zeros(int(np.prod(forme)))
    relatif = (places - coin) / pas
    base = np.round(relatif).astype(int)
    for v in np.stack(np.meshgrid(*[np.arange(-portee, portee + 1)] * 3, indexing="ij"), -1).reshape(-1, 3):
        case = base + v
        d2 = (((case - relatif) * pas) ** 2).sum(axis=1)
        np.add.at(grille, np.ravel_multi_index(tuple(case.T), forme), np.exp(-nettete * (d2 / rayon**2 - 1)))
    return grille.reshape(forme), coin


def forme_pleine(places, rayon=RAYON, nettete=NETTETE):
    """Le champ dont la surface vaut 1. Les bulles fermées et les miettes sont retirées : seuls les vrais passages restent."""
    grille, coin = densite(places, rayon, nettete, PAS)
    vides, _ = ndimage.label(grille < 1)
    grille[(vides > 0) & (vides != vides[0, 0, 0])] = 1.5
    pleins, _ = ndimage.label(grille >= 1)
    tailles = np.bincount(pleins.ravel())
    grille[np.isin(pleins, np.flatnonzero(tailles < 0.02 * tailles[1:].sum()))] = 0
    return np.log1p(grille).astype(np.float32), coin


def lipide():
    """Une tête ronde et deux queues souples, la tête en haut. Dessiné : la vraie membrane en mêle plusieurs sortes."""
    queue = lambda s: [[s * (1.9 + 0.7 * np.sin(t * 5 + s)), -3.0 - 12.5 * t, 0.7 * np.sin(t * 4 + 2 * s)] for t in np.linspace(0, 1, 12)]
    return np.array([[0.0, 0.0, 0.0], [0.8, -0.6, 0.4], [-0.7, -0.4, -0.5], *queue(-1.0), *queue(1.0)])


def formes(pieces):
    """Tout ce que Blender doit mailler."""
    champ, coin = forme_pleine(lipide(), 1.75, 1.6)
    rendu = {"pas": PAS, "pas_creux": PAS_CREUX, "lipide_forme": champ, "lipide_coin": coin}
    for nom, p in pieces.items():
        champ, coin = forme_pleine(p.places)
        large, coin_large = densite(p.places, 5.5, 1.0, PAS_CREUX)
        rendu |= {f"{nom}_forme": champ, f"{nom}_coin": coin, f"{nom}_creux": np.log1p(large).astype(np.float32), f"{nom}_coin_creux": coin_large,
                  f"{nom}_places": p.places, f"{nom}_teintes": teintes(p, nom)}
    return rendu


def main():
    dossier, sortie, lieux = map(Path, sys.argv[1:4])
    canal_k, premier = potassium(dossier)
    pieces = {"sodium": sodium(dossier), "potassium": canal_k, "nmda": nmda(dossier)}
    morceau, sites = filtre(canal_k, premier)
    np.savez_compressed(sortie, **formes(pieces))
    donnees = {
        "atomes": [[*(np.round(p / UNITE, 5).tolist()), e] for p, e in zip(morceau.places, morceau.elements.tolist())],
        "ions": [round(s / UNITE, 5) for s in sites],
        "poches": poches(pieces["nmda"]),
    }
    lieux.write_text(json.dumps(donnees, separators=(",", ":")) + "\n", encoding="utf8")
    for nom, p in pieces.items():
        r = np.hypot(p.places[:, 0], p.places[:, 2])
        etroit = [(int(h), round(float(r[np.abs(p.places[:, 1] - h) < 2].min()), 1)) for h in range(-24, 44, 4) if (np.abs(p.places[:, 1] - h) < 2).any()]
        print(nom, len(p.places), "atomes ; hauteur", p.places[:, 1].min().round(), p.places[:, 1].max().round(), "; rayon", r.max().round(), "; passage (hauteur, rayon) :", etroit)
    print("filtre :", len(morceau.places), "atomes ; ions à", np.round(sites, 1).tolist())


if __name__ == "__main__":
    main()

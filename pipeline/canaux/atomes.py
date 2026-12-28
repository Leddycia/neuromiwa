"""Lit une structure de la Protein Data Bank et la pose debout dans la membrane : dehors en haut, passage sur l'axe vertical.

Repère rendu : ångströms, y vers l'extérieur de la cellule, 0 au milieu de la membrane, passage en x = z = 0.
"""
import gzip
from dataclasses import dataclass

import numpy as np

GRAS = {"LEU", "ILE", "VAL", "PHE", "ALA", "MET", "TRP"}  # résidus qui fuient l'eau : ils marquent la traversée de la membrane
CHARGES = {"ASP", "GLU", "LYS", "ARG", "ASN", "GLN"}
EPAISSEUR = 30.0  # Å : le cœur gras d'une membrane


@dataclass(frozen=True)
class Atomes:
    places: np.ndarray  # n × 3, Å
    elements: np.ndarray
    noms: np.ndarray
    residus: np.ndarray
    numeros: np.ndarray
    chaines: np.ndarray

    def garder(self, choix):
        return Atomes(*(getattr(self, champ)[choix] for champ in self.__dataclass_fields__))

    def avec(self, places):
        return Atomes(places, self.elements, self.noms, self.residus, self.numeros, self.chaines)


def lire(chemin):
    """Les atomes de la protéine, sans l'hydrogène, les sucres ni les ions déposés."""
    colonnes, lignes = [], []
    with gzip.open(chemin, "rt", encoding="utf8") as fichier:
        for ligne in fichier:
            if ligne.startswith("_atom_site."):
                colonnes.append(ligne.split(".")[1].strip())
            elif colonnes and ligne.startswith("ATOM "):
                lignes.append(ligne.split())
            elif lignes and ligne.startswith("#"):
                break
    rang = {nom: i for i, nom in enumerate(colonnes)}
    table = np.array([l for l in lignes if l[rang["type_symbol"]] != "H"])
    prendre = lambda nom: table[:, rang[nom]]
    return Atomes(
        np.column_stack([prendre(f"Cartn_{a}").astype(float) for a in "xyz"]), prendre("type_symbol"),
        np.char.strip(prendre("label_atom_id"), '"'), prendre("label_comp_id"), prendre("auth_seq_id").astype(int), prendre("auth_asym_id"),
    )


def suite(atomes, chaine):
    """La suite des résidus d'une chaîne : numéros et noms."""
    ca = atomes.garder((atomes.noms == "CA") & (atomes.chaines == chaine))
    return ca.numeros, ca.residus


def chercher(atomes, chaine, motif):
    """Numéro du premier résidu d'un motif, ou erreur : une structure inattendue ne passe pas en silence."""
    numeros, noms = suite(atomes, chaine)
    for i in range(len(noms) - len(motif) + 1):
        if list(noms[i:i + len(motif)]) == list(motif):
            return int(numeros[i])
    raise ValueError(f"motif absent de la chaîne {chaine} : {'-'.join(motif)}")


def milieu_membrane(atomes, hauteur):
    """Hauteur où une tranche de 30 Å contient le plus de résidus gras et le moins de résidus chargés."""
    ca = atomes.noms == "CA"
    h, noms = hauteur[ca], atomes.residus[ca]
    poids = np.isin(noms, list(GRAS)).astype(float) - 1.4 * np.isin(noms, list(CHARGES))
    essais = np.arange(h.min(), h.max(), 0.5)
    notes = [poids[np.abs(h - e) < EPAISSEUR / 2].sum() for e in essais]
    return float(essais[int(np.argmax(notes))])


def redresser(atomes, haut, bas):
    """Pose le passage à la verticale : « haut » et « bas » sont deux points de l'axe, côté dehors et côté dedans."""
    y = (haut - bas) / np.linalg.norm(haut - bas)
    x = np.cross(y, [0.0, 0.0, 1.0] if abs(y[2]) < 0.9 else [0.0, 1.0, 0.0])
    x /= np.linalg.norm(x)
    places = (atomes.places - bas) @ np.column_stack([x, y, np.cross(x, y)])
    places[:, 1] -= milieu_membrane(atomes, places[:, 1])
    return atomes.avec(places)


def axe_de_symetrie(atomes, groupes):
    """L'axe d'une protéine faite de copies : la moyenne des copies d'un même atome tombe toujours dessus. Rend deux points de l'axe."""
    points = []
    for groupe in groupes:
        copies = [atomes.garder((atomes.chaines == c) & (atomes.noms == "CA")) for c in groupe]
        communs = set.intersection(*(set(c.numeros.tolist()) for c in copies))
        points.append(np.mean([c.places[np.isin(c.numeros, list(communs))] for c in copies], axis=0))
    points = np.concatenate(points)
    centre = points.mean(axis=0)
    sens = np.linalg.svd(points - centre, full_matrices=False)[2][0]
    if np.linalg.norm(np.cross(points - centre, sens), axis=1).max() > 1.5:
        raise ValueError("les copies ne sont pas rangées autour d'un seul axe")
    return centre + sens * 40, centre - sens * 40


def centre_de(atomes, chaine, numeros):
    """Milieu des carbones alpha de quelques résidus."""
    ca = (atomes.chaines == chaine) & (atomes.noms == "CA") & np.isin(atomes.numeros, numeros)
    if ca.sum() != len(numeros):
        raise ValueError(f"résidus absents de la chaîne {chaine} : {numeros}")
    return atomes.places[ca].mean(axis=0)

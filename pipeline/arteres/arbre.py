"""De l'axe des artères aux morceaux nommés : fonctions pures, sans écriture de fichier. Tout est en mm."""
from dataclasses import dataclass, replace

import numpy as np

from vaisseaux import Branche

JONCTION_MM = 1.5
TRONC = "tronc"  # les artères qui montent du cou, avant de se partager


@dataclass(frozen=True)
class Morceau:
    """Une partie d'artère d'un seul nom. `depart` : chemin déjà parcouru par le sang depuis le bas de l'image. `complete` : absent de l'image."""
    nom: str
    places: np.ndarray
    rayons: np.ndarray
    depart: float
    complete: bool = False


def chemin(places: np.ndarray) -> np.ndarray:
    return np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(places, axis=0), axis=1))])


def _jonction(branches: list[Branche], n: int) -> int:
    """Rang, dans la branche mère, du point d'où part la branche n."""
    return int(np.argmin(np.linalg.norm(branches[branches[n].parent].places - branches[n].places[0], axis=1)))


def _ranger(branches: dict[int, Branche]) -> list[Branche]:
    """Remet les branches en liste, chaque mère avant ses filles."""
    ordre = []
    while len(ordre) < len(branches):
        ordre += [n for n, b in branches.items() if n not in ordre and (b.parent < 0 or b.parent in ordre)]
    rang = {n: i for i, n in enumerate(ordre)}
    return [replace(branches[n], parent=rang.get(branches[n].parent, -1)) for n in ordre]


def retourner(branches: list[Branche], repere, portee_mm: float = 4.0) -> list[Branche]:
    """Deux artères se réunissent en une seule : la seconde a été suivie à l'envers, depuis leur jonction. Le sang y entre par son bout."""
    ecarts = [np.linalg.norm(b.places[-1] - repere) for b in branches]
    n = int(np.argmin(ecarts))
    if ecarts[n] > portee_mm or branches[n].parent < 0:
        raise ValueError(f"aucune branche ne finit près du repère {tuple(repere)}")
    suite = [n]
    while branches[branches[suite[0]].parent].parent >= 0:
        suite.insert(0, branches[suite[0]].parent)
    # Du tronc jusqu'au repère, l'artère a pu être suivie en plusieurs branches : leurs premières parties la composent, leurs fins en partent.
    coupes = [_jonction(branches, fille) for fille in suite[1:]] + [len(branches[n].places)]
    places = np.concatenate([branches[m].places[:k] for m, k in zip(suite, coupes)])[::-1]
    rayons = np.concatenate([branches[m].rayons[:k] for m, k in zip(suite, coupes)])[::-1]
    neuves = {k: b for k, b in enumerate(branches) if k not in suite}
    neuves[suite[0]] = Branche(places, rayons, -1)
    for mere, fille, k in zip(suite, suite[1:], coupes):
        neuves[fille] = Branche(branches[mere].places[k:], branches[mere].rayons[k:], suite[0])
    for k, b in list(neuves.items()):
        if k not in suite and b.parent in suite:
            neuves[k] = replace(b, parent=min(suite, key=lambda m: np.linalg.norm(neuves[m].places - b.places[0], axis=1).min()))
    return _ranger({k: b for k, b in neuves.items() if len(b.places) > 1})


def rogner(branches: list[Branche], dedans: list[np.ndarray]) -> list[Branche]:
    """Coupe la fin d'une branche qui a quitté le cerveau, sauf ce qui porte une autre branche ou rejoint une autre artère."""
    rognees = []
    for n, (b, la) in enumerate(zip(branches, dedans)):
        porte = max((_jonction(branches, k) for k, x in enumerate(branches) if x.parent == n), default=0)
        rejoint = any(np.linalg.norm(x.places - b.places[-1], axis=1).min() < JONCTION_MM for k, x in enumerate(branches) if k != n and x.parent != n)
        fin = max(int(np.flatnonzero(la)[-1]), porte) + 1 if la.any() and not rejoint else len(b.places)
        rognees.append(Branche(b.places[:fin], b.rayons[:fin], b.parent))
    return rognees


def nommer(branches: list[Branche], reperes: list[tuple[str, tuple[float, float, float]]], departs: np.ndarray, portee_mm: float = 4.0) -> list[Morceau]:
    """Nomme chaque artère à partir d'un point repéré près de son bout : le nom remonte jusqu'à l'endroit où elle quitte les autres."""
    noms = [[set() for _ in b.places] for b in branches]
    for nom, repere in reperes:
        ecarts = [np.linalg.norm(b.places - repere, axis=1) for b in branches]
        n = int(np.argmin([e.min() for e in ecarts]))
        if ecarts[n].min() > portee_mm:
            continue  # ce repère désigne une artère d'un autre morceau de l'image
        i = int(np.argmin(ecarts[n]))
        while True:
            for k in range(i + 1):
                noms[n][k].add(nom)
            if branches[n].parent < 0:
                break
            n, i = branches[n].parent, _jonction(branches, n)
    unique = set().union(*(s for branche in noms for s in branche))
    morceaux, etiquettes, parcours = [], [], []
    for n, branche in enumerate(branches):
        mere = branche.parent
        j = _jonction(branches, n) if mere >= 0 else 0
        herite = etiquettes[mere][min(j + 1, len(etiquettes[mere]) - 1)] if mere >= 0 else (next(iter(unique)) if len(unique) == 1 else TRONC)
        siennes = []
        for s in noms[n]:
            herite = TRONC if len(s) > 1 else next(iter(s)) if s else herite
            siennes.append(herite)
        etiquettes.append(siennes)
        parcours.append(chemin(branche.places) + (parcours[mere][j] if mere >= 0 else departs[n]))
        coupes = [0, *(k for k in range(1, len(siennes)) if siennes[k] != siennes[k - 1]), len(siennes)]
        for a, b in zip(coupes[:-1], coupes[1:]):
            debut = max(a - 1, 0)  # deux morceaux voisins se touchent
            if b - debut > 1:
                morceaux.append(Morceau(siennes[a], branche.places[debut:b], branche.rayons[debut:b], float(parcours[n][debut])))
    return morceaux


def relier(amont: Morceau, aval: Morceau, points: int = 12) -> Morceau:
    """Courbe douce entre deux morceaux d'une même artère, là où l'image a perdu le signal."""
    a, b = amont.places[-1], aval.places[0]
    ecart = np.linalg.norm(b - a)

    def elan(places):
        return (places[-1] - places[0]) / max(np.linalg.norm(places[-1] - places[0]), 1e-9) * ecart
    sortie, entree = elan(amont.places[-8:]), elan(aval.places[:8])
    t = np.linspace(0, 1, points)[:, None]
    places = (2 * t**3 - 3 * t**2 + 1) * a + (t**3 - 2 * t**2 + t) * sortie + (3 * t**2 - 2 * t**3) * b + (t**3 - t**2) * entree
    rayons = np.linspace(amont.rayons[-1], aval.rayons[0], points)
    return Morceau(aval.nom, places, rayons, amont.depart + float(chemin(amont.places)[-1]), True)


def en_pas(m: Morceau, pas_mm: float) -> Morceau:
    """Le même morceau, avec des points espacés régulièrement."""
    c = chemin(m.places)
    la = np.linspace(0, c[-1], max(3, round(c[-1] / pas_mm) + 1))
    return replace(m, places=np.stack([np.interp(la, c, m.places[:, k]) for k in range(3)], axis=1), rayons=np.interp(la, c, m.rayons))

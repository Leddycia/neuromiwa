"""Suivre les fibres de proche en proche : fonctions pures, sans écriture de fichier.

L'IRM de diffusion donne une direction par point de 2 mm. On avance dans cette direction, par petits pas,
jusqu'à sortir de la matière blanche ou jusqu'à un virage trop brusque.
"""
from dataclasses import dataclass

import numpy as np
from scipy.ndimage import gaussian_filter1d

PAS_MM = 0.8
FA_MIN = 0.16  # sous cette valeur, l'eau bouge presque autant dans tous les sens : la direction ne dit plus rien
VIRAGE_MAX = 40.0  # degrés par pas
PAS_MAX = 260
COINS = np.array(list(np.ndindex(2, 2, 2)))


@dataclass(frozen=True)
class Champ:
    """Directions (dans le repère du scanner), force de la direction, et passage des mm aux points de l'image."""
    directions: np.ndarray
    force: np.ndarray
    vers_points: np.ndarray


def lire(champ: Champ, places: np.ndarray, sens: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Direction et force à ces places. Un axe n'a pas de sens : chaque voisin est d'abord tourné comme `sens`."""
    p = places @ champ.vers_points[:3, :3].T + champ.vers_points[:3, 3]
    dedans = ((p >= 0) & (p <= np.array(champ.force.shape) - 1.001)).all(axis=1)
    p = np.clip(p, 0, np.array(champ.force.shape) - 1.001)
    bas = p.astype(int)
    reste = p - bas
    direction, force = np.zeros_like(places), np.zeros(len(places))
    for coin in COINS:
        poids = np.prod(np.where(coin, reste, 1 - reste), axis=1)
        rang = tuple((bas + coin).T)
        v, f = champ.directions[rang], champ.force[rang]
        accord = np.where((v * sens).sum(axis=1) < 0, -1.0, 1.0)
        direction += (poids * f * accord)[:, None] * v
        force += poids * f
    norme = np.linalg.norm(direction, axis=1)
    return direction / np.maximum(norme, 1e-9)[:, None], np.where(dedans & (norme > 1e-9), force, 0)


def _avancer(champ: Champ, departs: np.ndarray, sens: np.ndarray, permis) -> tuple[np.ndarray, np.ndarray]:
    """Une moitié de fibre par départ : les places successives et leur nombre."""
    chemin = np.full((len(departs), PAS_MAX + 1, 3), np.nan, np.float32)
    chemin[:, 0] = departs
    nombre, places, sens = np.ones(len(departs), int), departs.copy(), sens.copy()
    vivants, limite = np.arange(len(departs)), np.cos(np.radians(VIRAGE_MAX))
    for pas in range(1, PAS_MAX + 1):
        # Demi-pas d'abord : la direction prise au milieu du pas suit mieux les courbes.
        milieu, _ = lire(champ, places[vivants] + sens[vivants] * PAS_MM / 2, sens[vivants])
        suivantes = places[vivants] + milieu * PAS_MM
        direction, force = lire(champ, suivantes, milieu)
        bons = (force > FA_MIN) & ((direction * sens[vivants]).sum(axis=1) > limite) & permis(suivantes)
        vivants, suivantes, direction = vivants[bons], suivantes[bons], direction[bons]
        if len(vivants) == 0:
            break
        places[vivants], sens[vivants] = suivantes, direction
        chemin[vivants, pas], nombre[vivants] = suivantes, pas + 1
    return chemin, nombre


def suivre(champ: Champ, departs: np.ndarray, permis=lambda places: np.ones(len(places), bool)) -> list[np.ndarray]:
    """Une fibre par départ, suivie dans les deux sens. `permis` dit où une fibre a le droit d'aller."""
    departs = np.asarray(departs, float)
    premier, force = lire(champ, departs, np.tile([0.3, 0.5, 0.8], (len(departs), 1)))
    departs, premier = departs[force > FA_MIN], premier[force > FA_MIN]
    aller, n_aller = _avancer(champ, departs, premier, permis)
    retour, n_retour = _avancer(champ, departs, -premier, permis)
    return [np.concatenate([r[1:b][::-1], a[:n]]) for a, n, r, b in zip(aller, n_aller, retour, n_retour)]


def longueur(fibre: np.ndarray) -> float:
    return float(np.linalg.norm(np.diff(fibre, axis=0), axis=1).sum())


def en_points(fibre: np.ndarray, nombre: int) -> np.ndarray:
    """La même fibre avec un nombre fixe de points, à distances égales."""
    cumul = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(fibre, axis=0), axis=1))])
    ou = np.linspace(0, cumul[-1], nombre)
    return np.column_stack([np.interp(ou, cumul, fibre[:, axe]) for axe in range(3)])


def adoucir(fibre: np.ndarray, etendue_mm: float) -> np.ndarray:
    """Efface les angles que le suivi point par point laisse dans une fibre. Ses deux bouts ne bougent pas."""
    pas = 0.5
    fine = en_points(fibre, max(3, round(longueur(fibre) / pas) + 1))
    marge = min(len(fine) - 1, round(4 * etendue_mm / pas))
    large = np.pad(fine, ((marge, marge), (0, 0)), mode="reflect", reflect_type="odd")
    return gaussian_filter1d(large, etendue_mm / pas, axis=0)[marge:len(large) - marge]


def pres_du_milieu(fibres: np.ndarray, depuis: float, portee_mm: float) -> np.ndarray:
    """Garde les fibres qui ne s'écartent pas du milieu du faisceau, dans la partie qui commence à `depuis` (0 à 1). Fibres orientées."""
    fin = fibres[:, round(depuis * fibres.shape[1]):]
    return fibres[np.linalg.norm(fin - np.median(fin, axis=0), axis=2).max(axis=1) < portee_mm]


def ecarts(fibres: np.ndarray, repere: np.ndarray) -> np.ndarray:
    """Distance moyenne point à point entre chaque fibre et un repère, dans le meilleur des deux sens."""
    droit = np.linalg.norm(fibres - repere, axis=2).mean(axis=1)
    inverse = np.linalg.norm(fibres - repere[::-1], axis=2).mean(axis=1)
    return np.minimum(droit, inverse)


def orienter(fibres: np.ndarray, repere: np.ndarray) -> np.ndarray:
    """Toutes les fibres dans le même sens que le repère."""
    droit = np.linalg.norm(fibres - repere, axis=2).mean(axis=1)
    inverse = np.linalg.norm(fibres - repere[::-1], axis=2).mean(axis=1)
    return np.where((inverse < droit)[:, None, None], fibres[:, ::-1], fibres)


def sans_isolees(fibres: np.ndarray, portee_mm: float, voisines: int) -> np.ndarray:
    """Garde les fibres qui ont assez de voisines : une fibre seule est le plus souvent une erreur de suivi."""
    garde = np.array([(ecarts(fibres, f) < portee_mm).sum() - 1 >= voisines for f in fibres], bool)
    return fibres[garde]


def etaler(fibres: np.ndarray, nombre: int) -> np.ndarray:
    """Choisit des fibres bien réparties : la suivante est toujours la plus éloignée de celles déjà prises."""
    if len(fibres) <= nombre:
        return fibres
    prises = [int(np.argmin(ecarts(fibres, fibres.mean(axis=0))))]
    distance = ecarts(fibres, fibres[prises[0]])
    while len(prises) < nombre:
        prises.append(int(np.argmax(distance)))
        distance = np.minimum(distance, ecarts(fibres, fibres[prises[-1]]))
    return fibres[prises]

"""Le neurone réglable du site, calculé en Python.

Équations de Hodgkin et Huxley (1952), établies sur l'axone géant du calmar, à 6,3 °C.
Le site les résout pas à pas en TypeScript ; ici, SciPy les résout avec une autre méthode.
Deux méthodes différentes, un même résultat : c'est la vérification.

Unités : millivolts, millisecondes, microampères par cm².
"""
from __future__ import annotations

import argparse
import json
from dataclasses import asdict, dataclass
from pathlib import Path

import numpy as np
from scipy.integrate import solve_ivp

G_NA, G_K, G_FUITE = 120.0, 36.0, 0.3  # conductances, en mS/cm²
E_NA, E_K, E_FUITE = 50.0, -77.0, -54.387  # tensions d'équilibre, en mV
CAPACITE = 1.0  # µF/cm²
REPOS_MV = -65.0

DEBUT_MS = 10.0  # le courant commence ici
FIN_MS = 100.0  # la mesure s'arrête ici
PAS_MS = 0.1  # entre deux tensions rendues
IMPULSION_MV = 0.0  # la tension passe au-dessus : c'est une impulsion


@dataclass(frozen=True)
class Reglage:
    courant: float = 10.0  # µA/cm²
    duree: float = 50.0  # ms
    sodium: float = 1.0  # part des canaux sodium qui fonctionnent, de 0 à 1
    potassium: float = 1.0  # part des canaux potassium qui fonctionnent, de 0 à 1


@dataclass(frozen=True)
class Reponse:
    temps: np.ndarray  # ms
    tensions: np.ndarray  # mV
    impulsions: tuple[float, ...]  # l'instant de chaque impulsion, en ms


def _rapport(x: float) -> float:
    """x / (1 - e^-x), qui vaut 1 quand x vaut 0."""
    return 1.0 if x == 0 else x / -np.expm1(-x)


def vitesses(v: float) -> tuple[tuple[float, float], ...]:
    """À quelle vitesse les portes m, h et n s'ouvrent et se ferment à cette tension."""
    return (
        (_rapport((v + 40) / 10), 4 * np.exp(-(v + 65) / 18)),
        (0.07 * np.exp(-(v + 65) / 20), 1 / (1 + np.exp(-(v + 35) / 10))),
        (0.1 * _rapport((v + 55) / 10), 0.125 * np.exp(-(v + 65) / 80)),
    )


def au_repos(v: float = REPOS_MV) -> np.ndarray:
    return np.array([v, *(a / (a + b) for a, b in vitesses(v))])


def equations(etat: np.ndarray, courant: float, reglage: Reglage) -> list[float]:
    v, m, h, n = etat
    sodium = reglage.sodium * G_NA * m**3 * h * (E_NA - v)
    potassium = reglage.potassium * G_K * n**4 * (E_K - v)
    fuite = G_FUITE * (E_FUITE - v)
    portes = [a * (1 - x) - b * x for x, (a, b) in zip((m, h, n), vitesses(v), strict=True)]
    return [(courant + sodium + potassium + fuite) / CAPACITE, *portes]


def repondre(reglage: Reglage) -> Reponse:
    """La tension avant, pendant et après le courant. Les canaux changent au début de la mesure, à 0 ms."""

    def franchit(_t: float, etat: np.ndarray, *_: object) -> float:
        return etat[0] - IMPULSION_MV

    franchit.direction = 1  # en montant seulement

    temps = np.round(np.arange(0, FIN_MS + PAS_MS / 2, PAS_MS), 6)
    arret = min(DEBUT_MS + reglage.duree, FIN_MS)
    etat = au_repos()
    tensions = np.empty_like(temps)
    impulsions: tuple[float, ...] = ()
    # Le courant change d'un coup : chaque étape est résolue à part, pour que la méthode ne saute aucun changement.
    for debut, fin, courant in ((0.0, DEBUT_MS, 0.0), (DEBUT_MS, arret, reglage.courant), (arret, FIN_MS, 0.0)):
        if fin <= debut:
            continue
        voulus = (temps >= debut) & (temps <= fin)
        releves = np.union1d(temps[voulus], fin)
        resultat = solve_ivp(lambda t, y, i=courant: equations(y, i, reglage), (debut, fin), etat, method="LSODA",
                             t_eval=releves, events=franchit, rtol=1e-8, atol=1e-9, max_step=1.0)
        if not resultat.success:
            raise RuntimeError(f"Calcul interrompu : {resultat.message}")
        tensions[voulus] = resultat.y[0][np.isin(releves, temps)]
        impulsions += tuple(float(t) for t in resultat.t_events[0])
        etat = resultat.y[:, -1]
    return Reponse(temps, tensions, impulsions)


# Les réglages comparés au calcul du site (packages/sim/src/experience.test.ts).
CAS = (
    Reglage(), Reglage(courant=0), Reglage(courant=2), Reglage(courant=3), Reglage(courant=10, duree=2), Reglage(courant=7, duree=1),
    Reglage(courant=7, duree=80), Reglage(courant=30, duree=80), Reglage(sodium=0.5), Reglage(sodium=0.1), Reglage(sodium=0),
    Reglage(potassium=0.8), Reglage(courant=0, potassium=0.5), Reglage(courant=20, potassium=0.2),
)
REFERENCE = Path(__file__).with_name("reference.json")


def ecrire_reference() -> None:
    def fiche(reglage: Reglage) -> dict[str, object]:
        reponse = repondre(reglage)
        return {"reglage": asdict(reglage), "impulsions": [round(t, 3) for t in reponse.impulsions],
                "tensions": [round(float(v), 2) for v in reponse.tensions[::10]]}  # une par milliseconde

    lignes = ",\n".join(json.dumps(fiche(r), ensure_ascii=False) for r in CAS)
    REFERENCE.write_text(f"[\n{lignes}\n]\n", encoding="utf-8", newline="\n")


def main() -> None:
    lire = argparse.ArgumentParser(description="Calcule la réponse d'un neurone à un courant.")
    lire.add_argument("--courant", type=float, default=10, help="en µA/cm², 10 par défaut")
    lire.add_argument("--duree", type=float, default=50, help="en ms, 50 par défaut")
    lire.add_argument("--sodium", type=float, default=100, help="canaux sodium qui fonctionnent, en %%")
    lire.add_argument("--potassium", type=float, default=100, help="canaux potassium qui fonctionnent, en %%")
    lire.add_argument("--reference", action="store_true", help="refait reference.json, le fichier comparé au calcul du site")
    choix = lire.parse_args()
    if choix.reference:
        ecrire_reference()
        print(f"{REFERENCE.name} : {len(CAS)} réglages")
        return
    reponse = repondre(Reglage(choix.courant, choix.duree, choix.sodium / 100, choix.potassium / 100))
    print(f"Impulsions : {len(reponse.impulsions)}")
    print("Instants, en ms :", ", ".join(f"{t:.1f}" for t in reponse.impulsions) or "aucun")
    print(f"Tension la plus haute : {reponse.tensions.max():.1f} mV")


if __name__ == "__main__":
    main()

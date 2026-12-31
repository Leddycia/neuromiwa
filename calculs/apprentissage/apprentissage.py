"""Le neurone artificiel de la page « Entraîner une IA », calculé en Python.

Un neurone reçoit deux nombres par mangue (sa couleur et sa souplesse) et répond « mûre » ou « pas mûre ».
Il apprend à partir d'exemples, par descente de gradient sur l'erreur moyenne (l'entropie croisée).
Toutes les mangues sont inventées.
"""
from __future__ import annotations

import argparse
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
from numpy.typing import NDArray

Tableau = NDArray[np.float64]

REFERENCE = Path(__file__).with_name("reference.json")
DEPART = (-1.0, -2.0, 1.0)  # poids de la couleur, poids de la souplesse, biais
PAS = 2.0
CORRECTIONS = 200
RELEVES = (0, 1, 2, 5, 10, 20, 50, 100, 200)
PLACES = (
    (0.15, 0.2), (0.4, 0.15), (0.7, 0.1), (0.9, 0.2), (0.24, 0.44), (0.56, 0.36),
    (0.1, 0.6), (0.9, 0.45), (0.65, 0.6), (0.34, 0.76), (0.15, 0.9), (0.8, 0.85),
)
INVERSEES = (1, 4, 8, 11)  # les exemples dont la réponse est fausse dans le jeu « faux »


def est_mure(couleur: float, souplesse: float) -> bool:
    """La règle inventée pour l'essai : la souplesse compte deux fois plus que la couleur."""
    return couleur + 2 * souplesse > 1.5


@dataclass(frozen=True)
class Exemples:
    entrees: Tableau  # une ligne par mangue : couleur, souplesse, puis 1 pour le biais
    bonnes: Tableau  # 1 : mûre ; 0 : pas mûre


def preparer(mangues: list[tuple[float, float, int]]) -> Exemples:
    tableau = np.array(mangues, dtype=float)
    return Exemples(np.column_stack([tableau[:, :2], np.ones(len(tableau))]), tableau[:, 2])


def jeux() -> dict[str, list[tuple[float, float, int]]]:
    justes = [(c, s, int(est_mure(c, s))) for c, s in PLACES]
    return {
        "justes": justes,
        "deux": [justes[0], justes[7]],
        "faux": [(c, s, 1 - m if i in INVERSEES else m) for i, (c, s, m) in enumerate(justes)],
    }


def nouvelles() -> Exemples:
    """Cent mangues que le neurone n'a jamais vues, réparties sur tout le carré."""
    places = [((i + 0.5) / 10, (j + 0.5) / 10) for i in range(10) for j in range(10)]
    return preparer([(c, s, int(est_mure(c, s))) for c, s in places])


def erreur(nombres: Tableau, exemples: Exemples) -> float:
    sommes = exemples.entrees @ nombres
    return float(np.mean(np.logaddexp(0, sommes) - exemples.bonnes * sommes))


def pente(nombres: Tableau, exemples: Exemples) -> Tableau:
    """La pente de l'erreur : l'écart entre la réponse et la bonne réponse, multiplié par l'entrée."""
    reponses = 1 / (1 + np.exp(-(exemples.entrees @ nombres)))
    return exemples.entrees.T @ (reponses - exemples.bonnes) / len(exemples.bonnes)


def justes(nombres: Tableau, exemples: Exemples) -> int:
    return int(np.sum((exemples.entrees @ nombres > 0) == (exemples.bonnes == 1)))


def entrainer(exemples: Exemples, corrections: int = CORRECTIONS) -> list[Tableau]:
    suite = [np.array(DEPART)]
    for _ in range(corrections):
        suite.append(suite[-1] - PAS * pente(suite[-1], exemples))
    return suite


def relever() -> dict[str, Any]:
    jamais_vues = nouvelles()
    essais = []
    for nom, mangues in jeux().items():
        exemples = preparer(mangues)
        suite = entrainer(exemples)
        essais.append({
            "jeu": nom,
            "exemples": mangues,
            "releves": [{
                "correction": n,
                "nombres": [float(v) for v in suite[n]],
                "erreur": erreur(suite[n], exemples),
                "justes": justes(suite[n], exemples),
                "nouvelles": justes(suite[n], jamais_vues),
            } for n in RELEVES],
        })
    return {"depart": list(DEPART), "pas": PAS, "corrections": CORRECTIONS, "essais": essais}


def main() -> None:
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument("--reference", action="store_true", help="refaire reference.json, comparé au calcul du site")
    if options.parse_args().reference:
        releve = relever()
        essais = ",\n  ".join(json.dumps(e) for e in releve.pop("essais"))
        REFERENCE.write_text(json.dumps(releve)[:-1] + f', "essais": [\n  {essais}\n]}}\n', encoding="utf-8", newline="\n")
        print(f"Écrit : {REFERENCE.name}")
        return
    jamais_vues = nouvelles()
    for nom, mangues in jeux().items():
        exemples = preparer(mangues)
        for n in (0, CORRECTIONS):
            nombres = entrainer(exemples)[n]
            print(f"{nom:7} correction {n:3} : erreur {erreur(nombres, exemples):.2f}, {justes(nombres, exemples)} exemples justes sur {len(mangues)}, {justes(nombres, jamais_vues)} nouvelles mangues justes sur 100")


if __name__ == "__main__":
    main()

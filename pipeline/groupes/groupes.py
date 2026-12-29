"""Résume deux groupes de personnes, femmes et hommes, en courbes lissées et en pourcentages arrondis. Aucune personne n'en sort."""
import json
import math
import statistics
import sys
from pathlib import Path

from lire import Personne, lire_aomic, lire_dallas

AXE = {"debut": 700, "fin": 1600, "pas": 10}  # cm³, le même pour les deux études
ECART_MAX = 3  # au-delà de trois écarts entre quartiles, la mesure est tenue pour une erreur
HAUT = 1000  # hauteur du plus haut point de chaque étude
ENSEMBLE = 5  # vie privée : jamais moins de cinq personnes derrière une valeur


def points() -> range:
    return range(AXE["debut"], AXE["fin"] + 1, AXE["pas"])


def bornes(volumes: list[float]) -> tuple[float, float]:
    premier, _, troisieme = statistics.quantiles(volumes, n=4)
    return premier - ECART_MAX * (troisieme - premier), troisieme + ECART_MAX * (troisieme - premier)


def sans_erreurs(volumes: list[float]) -> list[float]:
    bas, haut = bornes(volumes)
    return [v for v in volumes if bas <= v <= haut]


def extremes_reunis(volumes: list[float]) -> list[float]:
    """Les cinq plus petits et les cinq plus grands volumes prennent leur moyenne : aucun ne désigne plus une personne."""
    tries = sorted(volumes)
    bas, milieu, haut = tries[:ENSEMBLE], tries[ENSEMBLE:-ENSEMBLE], tries[-ENSEMBLE:]
    return [statistics.mean(bas)] * ENSEMBLE + milieu + [statistics.mean(haut)] * ENSEMBLE


def largeur(volumes: list[float]) -> float:
    """La règle de Silverman : plus le groupe est grand, moins on lisse."""
    return 1.06 * statistics.stdev(volumes) * len(volumes) ** -0.2


def densite(volumes: list[float]) -> list[float]:
    """La part du groupe autour de chaque volume : une cloche par personne, puis la moyenne. La taille du groupe ne compte pas."""
    l = largeur(volumes)
    fois = 1 / (len(volumes) * l * math.sqrt(2 * math.pi))
    return [fois * sum(math.exp(-0.5 * ((x - v) / l) ** 2) for v in volumes) for x in points()]


def dessous(volumes: list[float]) -> list[int]:
    """La part de l'aire dessinée à gauche de chaque volume, en pour cent. 0 et 100 sont réservés aux volumes hors du groupe."""
    l = largeur(volumes)
    parts = [100 * statistics.mean(0.5 * (1 + math.erf((x - v) / (l * math.sqrt(2)))) for v in volumes) for x in points()]
    return [min(max(round(p), int(x > min(volumes))), 100 - int(x < max(volumes))) for x, p in zip(points(), parts)]


def recouvrement(a: list[float], b: list[float]) -> int:
    return round(100 * AXE["pas"] * sum(map(min, densite(a), densite(b))))


def resumer(personnes: list[Personne]) -> dict:
    bruts = {s: [p.volume for p in personnes if p.sexe == s] for s in ("femmes", "hommes")}
    groupes = {s: extremes_reunis(sans_erreurs(v)) for s, v in bruts.items()}
    formes = {s: densite(v) for s, v in groupes.items()}
    sommet = max(max(f) for f in formes.values())
    moyennes = {s: statistics.mean(v) for s, v in groupes.items()}
    return {
        "ages": [math.floor(min(p.age for p in personnes)), math.floor(max(p.age for p in personnes))],
        "ecart": round(100 * (moyennes["hommes"] / moyennes["femmes"] - 1), 1),
        "recouvrement": recouvrement(groupes["femmes"], groupes["hommes"]),
        **{s: {
            "nombre": len(v),
            "ecartes": len(bruts[s]) - len(v),
            "moyenne": round(moyennes[s]),
            "forme": [round(HAUT * y / sommet) for y in formes[s]],
            "dessous": dessous(v),
        } for s, v in groupes.items()},
    }


def principal(aomic: Path, dallas: Path, sortie: Path) -> None:
    etudes = {
        "jeunes": lire_aomic(str(aomic / "participants.tsv"), str(aomic / "aseg-volume.tsv")),
        "tous-ages": lire_dallas(str(dallas / "participants.tsv"), str(dallas / "Template_Structural_MRI.xlsx")),
    }
    resume = {"axe": AXE, "etudes": [{"id": nom, **resumer(personnes)} for nom, (personnes, _) in etudes.items()]}
    sortie.write_text(json.dumps(resume, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    for (nom, (personnes, incompletes)), e in zip(etudes.items(), resume["etudes"]):
        print(f"{nom} : {len(personnes)} personnes, {incompletes} fiches incomplètes, {e['ages'][0]} à {e['ages'][1]} ans, écart {e['ecart']} %, recouvrement {e['recouvrement']} %")
        for s in ("femmes", "hommes"):
            print(f"  {s} : {e[s]['nombre']}, moyenne {e[s]['moyenne']} cm³, {e[s]['ecartes']} mesure écartée")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit("Usage : groupes.py dossier_aomic dossier_dallas sortie.json")
    principal(*map(Path, sys.argv[1:]))

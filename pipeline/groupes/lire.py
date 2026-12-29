"""Lit les deux tableaux de mesures. Seuls l'âge, le sexe et le volume du cerveau en sortent : les autres colonnes ne sont jamais gardées."""
import csv
import re
import zipfile
from typing import NamedTuple
from xml.etree import ElementTree

MESURE = "BrainSegVolNotVent"  # le cerveau entier, sans les ventricules, en mm³ dans les deux études
XML = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
SEXES = {"female": "femmes", "f": "femmes", "male": "hommes", "m": "hommes"}


class Personne(NamedTuple):
    sexe: str
    age: float
    volume: float  # cm³


def nombre(texte: str | None) -> float | None:
    try:
        return float(texte or "")
    except ValueError:
        return None


def tableau(chemin: str) -> list[dict[str, str]]:
    with open(chemin, encoding="utf-8", newline="") as fichier:
        return list(csv.DictReader(fichier, delimiter="\t"))


def reunir(fiches: dict[str, tuple[str, str]], mesures: dict[str, str | None]) -> tuple[list[Personne], int]:
    """Les personnes dont on connaît le sexe, l'âge et le volume, puis le nombre de fiches incomplètes."""
    lues = []
    for cle, (sexe, age) in fiches.items():
        ans, volume = nombre(age), nombre(mesures.get(cle))
        if sexe in SEXES and ans is not None and volume is not None and volume > 0:
            lues.append(Personne(SEXES[sexe], ans, volume / 1000))
    return lues, len(fiches) - len(lues)


def lire_aomic(participants: str, volumes: str) -> tuple[list[Personne], int]:
    fiches = {l["participant_id"]: (l["sex"], l["age"]) for l in tableau(participants)}
    return reunir(fiches, {l["Measure:volume"]: l[MESURE] for l in tableau(volumes)})


def feuille(classeur: str, nom: str) -> list[dict[str, str | None]]:
    """Une feuille d'un fichier Excel, avec les seuls outils de Python : une ligne par personne, une clé par titre de colonne."""
    with zipfile.ZipFile(classeur) as archive:
        lire = lambda chemin: ElementTree.fromstring(archive.read(chemin))
        textes = ["".join(t.text or "" for t in si.iter(f"{{{XML['m']}}}t")) for si in lire("xl/sharedStrings.xml").findall("m:si", XML)]
        lien = next((f.get(REL) for f in lire("xl/workbook.xml").iterfind("m:sheets/m:sheet", XML) if f.get("name") == nom), None)
        if lien is None:
            raise ValueError(f"Feuille absente : {nom}")
        cible = next(r.get("Target") for r in lire("xl/_rels/workbook.xml.rels") if r.get("Id") == lien)
        rangees = [cellules(r, textes) for r in lire(f"xl/{cible}").iterfind("m:sheetData/m:row", XML)]
    titres, *lignes = rangees
    return [{titre: ligne.get(colonne) for colonne, titre in titres.items() if titre} for ligne in lignes]


def cellules(rangee: ElementTree.Element, textes: list[str]) -> dict[str, str | None]:
    lues = {}
    for case in rangee.findall("m:c", XML):
        valeur = case.find("m:v", XML)
        brut = None if valeur is None else valeur.text
        lues[re.match("[A-Z]+", case.get("r", "")).group()] = textes[int(brut)] if brut and case.get("t") == "s" else brut
    return lues


def lire_dallas(participants: str, classeur: str) -> tuple[list[Personne], int]:
    """Le premier examen seulement : une personne ne compte qu'une fois."""
    fiches = {l["participant_id"].removeprefix("sub-"): (l["Sex"], l["AgeMRI_W1"]) for l in tableau(participants)}
    return reunir(fiches, {str(l["S#"]): l[MESURE] for l in feuille(classeur, "GlobalVariables-W1") if l.get("S#")})

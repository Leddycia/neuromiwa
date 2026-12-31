"""L'EEG du site : l'extrait montré, et la force de ses ondes, calculés en Python.

Un EEG mesure la tension électrique à la surface de la tête. Ce programme :
1. lit un enregistrement au format EDF ;
2. en tire l'extrait que le site affiche ;
3. sépare ses ondes en cinq bandes et mesure la force de chacune.

Le site refait l'étape 3 en TypeScript, avec sa propre transformée de Fourier. Un essai compare les deux.

Unités : microvolts (µV), secondes, hertz (Hz, le nombre d'ondes par seconde).
"""
from __future__ import annotations

import argparse
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy.signal import butter, resample_poly, sosfiltfilt

RACINE = Path(__file__).resolve().parents[2]
BRUTS = RACINE / "assets-raw" / "ds005385"  # hors du dépôt public : voir README.md
EXTRAIT = RACINE / "packages" / "scenes" / "src" / "eeg" / "extrait.json"
REFERENCE = Path(__file__).with_name("reference.json")

# Les limites des bandes viennent de l'étude d'où sort l'enregistrement (Getzmann et al., 2024), qui n'en donne pas pour le haut
# de gamma. Ici 45 Hz : en Allemagne, le courant du secteur ajoute un parasite à 50 Hz.
BANDES = {"delta": (0.5, 4), "theta": (4, 8), "alpha": (8, 12), "beta": (12, 30), "gamma": (30, 45)}
ETATS = {"fermes": "EyesClosed", "ouverts": "EyesOpen"}

CAPTEUR = "Oz"  # à l'arrière de la tête, au milieu
FREQUENCE = 128  # mesures par seconde dans l'extrait, contre 1 000 dans le fichier d'origine
DEBUT_S = 60  # le même passage dans les deux enregistrements, fixé avant de les regarder
DUREE_S = 64  # 64 s à 128 mesures par seconde : 8 192 mesures, une puissance de 2
DERIVE_HZ = 0.3  # en dessous, les dérives lentes des capteurs
PAS_UV = 0.1  # finesse de l'extrait


@dataclass(frozen=True)
class Enregistrement:
    capteurs: tuple[str, ...]
    frequences: tuple[float, ...]  # mesures par seconde, pour chaque capteur
    signaux: tuple[np.ndarray, ...]  # µV

    def signal(self, capteur: str) -> tuple[np.ndarray, float]:
        if capteur not in self.capteurs:
            raise ValueError(f"Capteur absent : {capteur}")
        i = self.capteurs.index(capteur)
        return self.signaux[i], self.frequences[i]


def lire_edf(chemin: Path) -> Enregistrement:
    """Lit un fichier EDF : un en-tête en texte, puis des blocs de nombres entiers, capteur après capteur."""
    octets = chemin.read_bytes()

    def texte(debut: int, longueur: int) -> str:
        return octets[debut:debut + longueur].decode("latin-1").strip()

    taille, blocs, duree, nombre = int(texte(184, 8)), int(texte(236, 8)), float(texte(244, 8)), int(texte(252, 4))
    champs: dict[str, list[str]] = {}
    place = 256
    for nom, largeur in (("nom", 16), ("type", 80), ("unite", 8), ("min", 8), ("max", 8), ("min_n", 8), ("max_n", 8),
                         ("filtre", 80), ("mesures", 8), ("libre", 32)):
        champs[nom] = [texte(place + i * largeur, largeur) for i in range(nombre)]
        place += nombre * largeur
    mesures = [int(m) for m in champs["mesures"]]
    attendu = taille + 2 * blocs * sum(mesures)
    if place != taille or len(octets) != attendu:
        raise ValueError(f"Fichier EDF incomplet : {len(octets)} octets au lieu de {attendu}")

    entiers = np.frombuffer(octets, dtype="<i2", offset=taille).reshape(blocs, -1)
    bords = np.cumsum([0, *mesures])
    signaux = []
    for i in range(nombre):
        bas, haut, bas_n, haut_n = (float(champs[c][i]) for c in ("min", "max", "min_n", "max_n"))
        signaux.append((entiers[:, bords[i]:bords[i + 1]].ravel() - bas_n) * (haut - bas) / (haut_n - bas_n) + bas)
    return Enregistrement(tuple(champs["nom"]), tuple(m / duree for m in mesures), tuple(signaux))


def extraire(signal: np.ndarray, frequence: float) -> np.ndarray:
    """Le passage montré par le site : sans dérive lente, à 128 mesures par seconde."""
    if frequence != int(frequence):
        raise ValueError(f"Fréquence inattendue : {frequence}")
    sans_derive = sosfiltfilt(butter(2, DERIVE_HZ, "highpass", fs=frequence, output="sos"), signal)
    commun = np.gcd(FREQUENCE, int(frequence))
    reduit = resample_poly(sans_derive, FREQUENCE // commun, int(frequence) // commun)
    passage = reduit[DEBUT_S * FREQUENCE:(DEBUT_S + DUREE_S) * FREQUENCE]
    if len(passage) != DUREE_S * FREQUENCE:
        raise ValueError("Enregistrement trop court")
    return passage


def garder(signal: np.ndarray, bande: tuple[float, float], frequence: float = FREQUENCE) -> np.ndarray:
    """Ne garde que les ondes d'une bande : du bas de la bande, compris, au haut, non compris."""
    ondes = np.fft.rfft(signal)
    hertz = np.fft.rfftfreq(len(signal), 1 / frequence)
    bas, haut = bande
    return np.fft.irfft(np.where((hertz >= bas) & (hertz < haut), ondes, 0), len(signal))


def force(signal: np.ndarray) -> float:
    """La force d'une onde : sa valeur efficace, en µV (racine de la moyenne des carrés)."""
    return float(np.sqrt(np.mean(np.square(signal))))


def lire_extrait() -> dict[str, np.ndarray]:
    fiche = json.loads(EXTRAIT.read_text(encoding="utf-8"))
    return {etat: np.array(fiche[etat]) * PAS_UV for etat in ETATS}


def fichier_brut(etat: str) -> Path:
    return BRUTS / f"sub-004_ses-1_task-{ETATS[etat]}_acq-pre_eeg.edf"


def calculer_extrait() -> dict[str, list[int]]:
    return {etat: [round(float(v) / PAS_UV) for v in extraire(*lire_edf(fichier_brut(etat)).signal(CAPTEUR))] for etat in ETATS}


def calculer_reference() -> dict[str, dict[str, dict[str, object]]]:
    """Pour chaque état et chaque bande : la force, et une mesure du signal filtré par demi-seconde."""
    return {etat: {nom: {"force": round(force(filtre := garder(signal, bande)), 4), "signal": [round(float(v), 3) for v in filtre[::64]]}
                   for nom, bande in BANDES.items()} for etat, signal in lire_extrait().items()}


def ecrire(chemin: Path, contenu: dict[str, object]) -> None:
    lignes = ",\n".join(f"  {json.dumps(cle)}: {json.dumps(valeur, separators=(',', ':'))}" for cle, valeur in contenu.items())
    chemin.write_text(f"{{\n{lignes}\n}}\n", encoding="utf-8", newline="\n")


def main() -> None:
    lire = argparse.ArgumentParser(description="Mesure la force des ondes de l'EEG montré par le site.")
    lire.add_argument("--extrait", action="store_true", help="refait l'extrait du site à partir des fichiers d'origine")
    lire.add_argument("--reference", action="store_true", help="refait reference.json, le fichier comparé au calcul du site")
    choix = lire.parse_args()
    if choix.extrait:
        ecrire(EXTRAIT, calculer_extrait())
        print(f"{EXTRAIT.name} : {EXTRAIT.stat().st_size / 1000:.0f} ko")
    if choix.reference:
        ecrire(REFERENCE, calculer_reference())
        print(f"{REFERENCE.name} : {len(ETATS)} enregistrements, {len(BANDES)} bandes")
    print("Force des ondes, en µV   yeux fermés   yeux ouverts")
    signaux = lire_extrait()
    for nom, bande in BANDES.items():
        fermes, ouverts = (force(garder(signaux[etat], bande)) for etat in ETATS)
        print(f"{nom:<6} {bande[0]:>4} à {bande[1]:<3} Hz {fermes:>16.1f} {ouverts:>14.1f}")


if __name__ == "__main__":
    main()

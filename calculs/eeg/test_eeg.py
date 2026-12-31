"""Contrôles du calcul de l'EEG. Lancer : python -m pytest calculs/eeg"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pytest
from scipy.signal import butter, sosfiltfilt, welch

from eeg import (BANDES, CAPTEUR, DUREE_S, ETATS, FREQUENCE, REFERENCE, calculer_extrait, calculer_reference, extraire, fichier_brut,
                 force, garder, lire_edf, lire_extrait)

TEMPS = np.arange(DUREE_S * FREQUENCE) / FREQUENCE


def onde(hertz: float, hauteur: float, temps: np.ndarray = TEMPS) -> np.ndarray:
    return hauteur * np.sin(2 * np.pi * hertz * temps)


def ecrire_edf(chemin: Path, signaux: dict[str, np.ndarray], frequence: int) -> None:
    """Un petit fichier EDF, un bloc par seconde, de -100 à 100 µV."""
    def case(valeur: object, largeur: int) -> bytes:
        return str(valeur).ljust(largeur).encode("latin-1")

    n, blocs = len(signaux), len(next(iter(signaux.values()))) // frequence
    tete = b"".join([case(0, 8), case("X", 80), case("X", 80), case("01.01.01", 8), case("00.00.00", 8), case(256 * (n + 1), 8), case("", 44),
                     case(blocs, 8), case(1, 8), case(n, 4)])
    tete += b"".join(case(nom, 16) for nom in signaux)
    tete += b"".join(case(v, largeur) * n for v, largeur in (("", 80), ("µV", 8), (-100, 8), (100, 8), (-32768, 8), (32767, 8), ("", 80), (frequence, 8), ("", 32)))
    entiers = [np.round((s + 100) * 65535 / 200 - 32768).astype("<i2").reshape(blocs, frequence) for s in signaux.values()]
    chemin.write_bytes(tete + np.concatenate(entiers, axis=1).tobytes())


def test_lit_un_fichier_edf(tmp_path: Path) -> None:
    temps = np.arange(3 * 200) / 200
    signaux = {"Fz": onde(3, 40, temps), "Oz": onde(10, 20, temps)}
    ecrire_edf(tmp_path / "essai.edf", signaux, 200)
    lu, frequence = lire_edf(tmp_path / "essai.edf").signal("Oz")
    assert frequence == 200
    np.testing.assert_allclose(lu, signaux["Oz"], atol=0.01)
    with pytest.raises(ValueError, match="absent"):
        lire_edf(tmp_path / "essai.edf").signal("Cz")


def test_refuse_un_fichier_coupe(tmp_path: Path) -> None:
    ecrire_edf(tmp_path / "essai.edf", {"Oz": onde(10, 20, np.arange(400) / 200)}, 200)
    (tmp_path / "coupe.edf").write_bytes((tmp_path / "essai.edf").read_bytes()[:-10])
    with pytest.raises(ValueError, match="incomplet"):
        lire_edf(tmp_path / "coupe.edf")


def test_l_extrait_garde_les_ondes_et_retire_la_derive() -> None:
    temps = np.arange(184 * 1000) / 1000
    passage = extraire(onde(10, 20, temps) + 500 + 3 * temps, 1000)
    assert len(passage) == len(TEMPS)
    np.testing.assert_allclose(passage, onde(10, 20), atol=0.2)


def test_separe_deux_ondes_melangees() -> None:
    melange = onde(2, 30) + onde(10, 20) + onde(20, 5)
    np.testing.assert_allclose(garder(melange, BANDES["alpha"]), onde(10, 20), atol=1e-9)
    assert force(garder(melange, BANDES["delta"])) == pytest.approx(30 / np.sqrt(2))
    assert force(garder(melange, BANDES["gamma"])) == pytest.approx(0, abs=1e-9)


def test_les_bandes_se_suivent_sans_trou() -> None:
    limites = list(BANDES.values())
    assert [haut for _, haut in limites[:-1]] == [bas for bas, _ in limites[1:]]


@pytest.mark.parametrize("etat", ETATS)
def test_les_cinq_bandes_additionnees_redonnent_le_signal(etat: str) -> None:
    signal = lire_extrait()[etat]
    np.testing.assert_allclose(sum(garder(signal, b) for b in BANDES.values()), garder(signal, (0.5, 45)), atol=1e-9)


@pytest.mark.parametrize("etat", ETATS)
@pytest.mark.parametrize("nom", BANDES)
def test_deux_autres_methodes_donnent_presque_la_meme_force(etat: str, nom: str) -> None:
    """Un filtre de Butterworth et la méthode de Welch : d'autres façons courantes de mesurer une bande."""
    signal, (bas, haut) = lire_extrait()[etat], BANDES[nom]
    attendue = force(garder(signal, (bas, haut)))
    filtre = sosfiltfilt(butter(6, (bas, haut), "bandpass", fs=FREQUENCE, output="sos"), signal)
    assert force(filtre) == pytest.approx(attendue, rel=0.1)  # ses bords en pente affaiblissent un peu les ondes aux limites de la bande
    # Des fenêtres de 8 s qui se recouvrent aux trois quarts : chaque instant compte autant, même le grand pic de la 49e seconde.
    hertz, densite = welch(signal, FREQUENCE, nperseg=8 * FREQUENCE, noverlap=6 * FREQUENCE)
    dedans = (hertz >= bas) & (hertz < haut)
    assert np.sqrt(densite[dedans].sum() * hertz[1]) == pytest.approx(attendue, rel=0.05)


def test_la_reference_est_a_jour() -> None:
    ecrite, refaite = json.loads(REFERENCE.read_text(encoding="utf-8")), calculer_reference()
    assert {etat: list(bandes) for etat, bandes in ecrite.items()} == {etat: list(bandes) for etat, bandes in refaite.items()}
    for etat, bandes in refaite.items():
        for nom, mesure in bandes.items():
            assert [ecrite[etat][nom]["force"], *ecrite[etat][nom]["signal"]] == pytest.approx([mesure["force"], *mesure["signal"]], abs=2e-3)  # l'arrondi dépend du processeur


@pytest.mark.skipif(not all(fichier_brut(e).exists() for e in ETATS), reason="fichiers d'origine absents : ils ne sont pas dans le dépôt public")
def test_l_extrait_vient_bien_des_fichiers_d_origine() -> None:
    for etat, valeurs in calculer_extrait().items():
        np.testing.assert_allclose(lire_extrait()[etat], np.array(valeurs) * 0.1, atol=0.11)
        assert CAPTEUR in lire_edf(fichier_brut(etat)).capteurs

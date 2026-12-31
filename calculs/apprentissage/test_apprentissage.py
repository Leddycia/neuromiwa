"""Contrôles du neurone entraîné en Python. Lancer : .venv/Scripts/python -m pytest calculs/apprentissage"""
import json

import numpy as np
import pytest
from scipy.optimize import approx_fprime, minimize

from apprentissage import CORRECTIONS, DEPART, REFERENCE, entrainer, erreur, jeux, justes, nouvelles, pente, preparer, relever


@pytest.mark.parametrize("nom", ["justes", "deux", "faux"])
def test_la_pente_est_celle_de_l_erreur(nom: str) -> None:
    exemples = preparer(jeux()[nom])
    for nombres in (np.array(DEPART), np.array([4.0, 9.0, -7.0]), np.zeros(3)):
        np.testing.assert_allclose(pente(nombres, exemples), approx_fprime(nombres, erreur, 1e-7, exemples), atol=1e-6)


@pytest.mark.parametrize("nom", ["justes", "deux", "faux"])
def test_l_erreur_ne_remonte_jamais(nom: str) -> None:
    exemples = preparer(jeux()[nom])
    erreurs = [erreur(n, exemples) for n in entrainer(exemples)]
    assert all(apres <= avant + 1e-12 for avant, apres in zip(erreurs, erreurs[1:]))


def test_avec_des_exemples_faux_l_erreur_atteint_son_minimum() -> None:
    # SciPy cherche la plus petite erreur possible par une autre méthode : l'entraînement y est arrivé.
    exemples = preparer(jeux()["faux"])
    mieux = minimize(erreur, np.zeros(3), args=(exemples,), method="BFGS").fun
    assert erreur(entrainer(exemples)[-1], exemples) == pytest.approx(mieux, abs=2e-3)
    assert mieux > 0.6


@pytest.mark.parametrize(("nom", "avant", "apres"), [("justes", (4, 25), (12, 98)), ("deux", (0, 25), (2, 62)), ("faux", (6, 25), (9, 59))])
def test_ce_que_le_site_annonce(nom: str, avant: tuple[int, int], apres: tuple[int, int]) -> None:
    exemples = preparer(jeux()[nom])
    suite = entrainer(exemples)
    assert (justes(suite[0], exemples), justes(suite[0], nouvelles())) == avant
    assert (justes(suite[CORRECTIONS], exemples), justes(suite[CORRECTIONS], nouvelles())) == apres


def test_la_reference_est_a_jour() -> None:
    ecrite, refaite = json.loads(REFERENCE.read_text(encoding="utf-8")), json.loads(json.dumps(relever()))
    assert [e["jeu"] for e in ecrite["essais"]] == [e["jeu"] for e in refaite["essais"]]
    assert {**ecrite, "essais": None} == {**refaite, "essais": None}
    for avant, apres in zip(ecrite["essais"], refaite["essais"], strict=True):
        assert avant["exemples"] == apres["exemples"]
        for a, b in zip(avant["releves"], apres["releves"], strict=True):
            assert [a["correction"], a["justes"], a["nouvelles"]] == [b["correction"], b["justes"], b["nouvelles"]]
            assert [*a["nombres"], a["erreur"]] == pytest.approx([*b["nombres"], b["erreur"]], abs=1e-9)  # le dernier chiffre dépend du processeur

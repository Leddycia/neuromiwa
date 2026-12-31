"""Contrôles du neurone calculé en Python. Lancer : .venv/Scripts/python -m pytest calculs/neurone"""
import json

import numpy as np
import pytest

from neurone import CAS, DEBUT_MS, REFERENCE, REPOS_MV, Reglage, au_repos, repondre


def nombre(**reglage: float) -> int:
    return len(repondre(Reglage(**reglage)).impulsions)


def test_au_repos_les_portes_ont_leurs_valeurs_connues() -> None:
    # Valeurs classiques des équations de 1952 à la tension de repos : m = 0,053 ; h = 0,596 ; n = 0,318.
    np.testing.assert_allclose(au_repos()[1:], [0.0529, 0.5961, 0.3177], atol=1e-3)


def test_sans_courant_la_tension_reste_au_repos() -> None:
    assert np.abs(repondre(Reglage(courant=0)).tensions - REPOS_MV).max() < 0.1


@pytest.mark.parametrize(("courant", "attendu"), [(2, 0), (3, 1), (10, 4)])
def test_plus_de_courant_donne_plus_d_impulsions(courant: float, attendu: int) -> None:
    assert nombre(courant=courant) == attendu


def test_un_courant_bref_ne_donne_qu_une_impulsion() -> None:
    assert nombre(courant=10, duree=2) == 1


def test_tout_ou_rien() -> None:
    hauteurs = [repondre(Reglage(courant=c, duree=2)).tensions.max() for c in (7, 30)]
    assert abs(hauteurs[1] - hauteurs[0]) < 5


def test_sans_canaux_sodium_aucune_impulsion() -> None:
    assert nombre(courant=30, sodium=0) == 0


def test_avec_peu_de_canaux_potassium_le_neurone_part_seul() -> None:
    assert nombre(courant=0, potassium=0.5) > 1


def test_aucune_impulsion_avant_le_courant() -> None:
    assert min(repondre(Reglage()).impulsions) > DEBUT_MS


def test_la_reference_est_a_jour() -> None:
    fiches = json.loads(REFERENCE.read_text(encoding="utf-8"))
    assert [Reglage(**f["reglage"]) for f in fiches] == list(CAS)
    for fiche, reglage in zip(fiches, CAS, strict=True):
        reponse = repondre(reglage)
        np.testing.assert_allclose(fiche["impulsions"], reponse.impulsions, atol=0.01)
        np.testing.assert_allclose(fiche["tensions"], reponse.tensions[::10], atol=0.05)

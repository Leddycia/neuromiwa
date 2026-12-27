"""Tests de la synapse : lecture de H01, largeur de la fente, trajets, vésicules. Lancer depuis ce dossier : python -m unittest test_synapse"""
import json
import unittest
from pathlib import Path

import numpy as np

import champ
import h01

LIEUX = Path(__file__).resolve().parents[2] / "packages/scenes/src/synapse/lieux.json"


def deux_murs(n=40):
    """Deux cellules face à face, séparées par une bande vide de 40 nm."""
    y = np.arange(n)[None, :, None] * champ.PAS * np.ones((n, 1, n))
    haut = n * champ.PAS / 2 + 20
    return (haut - y).astype(np.float32), (y - (haut - 40)).astype(np.float32)


class Lecture(unittest.TestCase):
    def test_numero_de_bloc(self):
        self.assertEqual([h01.morton(p, (4, 4, 4)) for p in [(0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1), (3, 3, 3)]], [0, 1, 2, 4, 63])

    def test_un_axe_court_ne_compte_pas(self):
        self.assertEqual(h01.morton((2, 1, 0), (4, 2, 1)), 0b110)


class Fente(unittest.TestCase):
    def test_les_membranes_se_rapprochent_dans_la_zone_seulement(self):
        a, b = deux_murs()
        pres = sum(champ.regler_la_fente(a, b, np.ones_like(a)))
        self.assertAlmostEqual(float(pres[5, 20, 5]), champ.FENTE_NM, places=3)
        loin = sum(champ.regler_la_fente(a, b, np.zeros_like(a)))
        self.assertAlmostEqual(float(loin[5, 20, 5]), 40, places=3)

    def test_repere_droit_et_tourne_vers_le_bouton(self):
        points = np.random.default_rng(1).normal(size=(300, 3)) * [90, 4, 60]
        axes = champ.repere(points, np.array([0, -1.0, 0]))
        np.testing.assert_allclose(axes @ axes.T, np.eye(3), atol=1e-9)
        self.assertLess(axes[1][1], -0.9)
        self.assertAlmostEqual(float(np.linalg.det(axes)), 1, places=6)


class Trajets(unittest.TestCase):
    def test_on_suit_la_cellule_sans_traverser_le_vide(self):
        dedans = np.zeros((40, 40, 12), bool)
        dedans[:8], dedans[:, :8], dedans[32:] = True, True, True  # un U
        depart = np.zeros_like(dedans)
        depart[:8, 36:] = True
        trajet = champ.chemins(dedans, depart)
        droit = 28 * champ.PAS
        self.assertEqual(float(trajet[1, 19, 2]), 0)
        self.assertGreater(float(trajet[18, 19, 2]), 2 * droit)

    def test_points_espaces(self):
        points = np.array([[0.0, 0, 0], [1, 0, 0], [10, 0, 0], [5, 0, 0]])
        self.assertEqual(champ.espacer(points, 3, 0), [0, 2, 3])

    def test_l_impulsion_vient_du_bout_le_plus_lointain(self):
        dedans = np.zeros((40, 24, 24), bool)
        dedans[:, 6:18, 6:18] = True
        bout, nombre = champ.arrivee_de_l_axone(dedans, np.array([8.0, 12, 12]) * champ.PAS)
        self.assertEqual(nombre, 2)
        self.assertTrue(bout[38, 10, 10] and not bout[1, 10, 10])


class Lieux(unittest.TestCase):
    def test_fichier_livre(self):
        lieux = json.loads(LIEUX.read_text(encoding="utf-8"))
        vesicules = np.array(lieux["vesicules"])
        self.assertEqual((len(vesicules), len(lieux["ouvertures"])), (champ.VESICULES, lieux["arrimees"]))
        ecarts = np.linalg.norm(vesicules[:, None] - vesicules[None], axis=2) + np.eye(len(vesicules))
        self.assertGreater(ecarts.min(), 2 * lieux["rayon"])
        self.assertAlmostEqual(lieux["largeur"] * 1000, champ.FENTE_NM, delta=0.6)


if __name__ == "__main__":
    unittest.main()

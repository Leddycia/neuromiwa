"""Contrôles de la lecture du relevé, des couches et des neurones du cortex."""
import tempfile
import unittest
import zipfile
from pathlib import Path

import numpy as np

import arbres as a
import lire


def trait(debut, fin, n=21, rayon=0.5):
    """Un morceau droit : chaque point suit le précédent."""
    return np.linspace(debut, fin, n).astype(float), np.full(n, rayon), np.arange(-1, n - 1)


CORPS = (np.linspace([0, 0, 0], [40, 0, 0], 41), np.concatenate([[8.0], np.full(40, 0.6)]), np.arange(-1, 40))


class Lecture(unittest.TestCase):
    def test_les_blocs_se_suivent_comme_dans_le_format_publie(self):
        self.assertEqual([lire.morton(p, (4, 4, 1)) for p in ((0, 0, 0), (1, 0, 0), (0, 1, 0), (3, 3, 0))], [0, 1, 2, 15])
        self.assertEqual(lire.morton((2, 1, 0), (4, 2, 1)), 6)  # le côté le plus court n'a plus de bit à donner

    def test_un_neurone_dont_les_points_sont_melanges_se_relit(self):
        texte = "7 0 100 0 0 1000 5\n5 0 0 0 0 1000 -1\n9 0 200 0 0 1000 7\n"
        with tempfile.TemporaryDirectory() as d:
            with zipfile.ZipFile(Path(d) / "104_proofread_neurons_swc.zip", "w") as z:
                z.writestr("12.0.swc", texte)
            points, rayons, avant = lire.neurones(Path(d))["12"][0]
        self.assertEqual(avant.tolist(), [1, -1, 0])
        np.testing.assert_allclose(points[:, 0], [3.2, 0, 6.4])
        np.testing.assert_allclose(rayons, 1)

    def test_un_parent_absent_est_signale(self):
        with tempfile.TemporaryDirectory() as d:
            with zipfile.ZipFile(Path(d) / "104_proofread_neurons_swc.zip", "w") as z:
                z.writestr("12.0.swc", "1 0 0 0 0 1 -1\n2 0 0 0 0 1 8\n")
            with self.assertRaises(ValueError):
                lire.neurones(Path(d))


class Couches(unittest.TestCase):
    CARTE = np.repeat(np.repeat(np.arange(1, 8)[:, None], 30, axis=1), 10, axis=0)  # sept bandes, la surface en haut de l'image

    def test_chaque_point_trouve_sa_couche_ou_rien(self):
        points = np.array([[10, 5, 0], [10, 65, 0], [-5, 5, 0], [10, 900, 0]]) * lire.PAS_CARTE
        self.assertEqual(lire.couche_de(self.CARTE, points).tolist(), [1, 7, 0, 0])

    def test_la_surface_est_en_haut_et_rien_n_est_inverse(self):
        repere = lire.reperer(self.CARTE, 100)
        haut, bas = repere.poser(np.array([[15, 5, 50], [15, 65, 50]]) * [lire.PAS_CARTE, lire.PAS_CARTE, 1.0])
        self.assertGreater(haut[1], bas[1])
        self.assertAlmostEqual(np.linalg.det(repere.rotation), 1)
        self.assertAlmostEqual(haut[2], 0)


class Neurones(unittest.TestCase):
    def test_un_morceau_proche_se_rattache_et_le_chemin_continue(self):
        arbre = a.enraciner([CORPS, trait((41, 0, 0), (81, 0, 0))], np.array([[0.0, 0, 0]]), np.array([8.0]))
        self.assertAlmostEqual(arbre.chemin.max(), 81, places=3)
        self.assertFalse(arbre.pont.any())

    def test_un_trou_du_trace_reste_vide(self):
        arbre = a.enraciner([CORPS, trait((60, 0, 0), (100, 0, 0))], np.array([[0.0, 0, 0]]), np.array([8.0]))
        self.assertEqual(int(arbre.pont.sum()), 1)
        suites = a.branches(arbre, np.ones(len(arbre.points), bool))
        for s in suites:
            self.assertLess(np.linalg.norm(np.diff(arbre.points[s], axis=0), axis=1).max(), a.PONT_VISIBLE)

    def test_un_petit_morceau_isole_est_oublie(self):
        points, *_ = a.reunir([CORPS, trait((60, 0, 0), (65, 0, 0), 6)])
        self.assertEqual(len(points), len(CORPS[0]))

    def test_une_pousse_courte_disparait_pas_une_branche(self):
        def avec(longueur):
            points = np.vstack([CORPS[0], [[20, y, 0] for y in np.arange(1, longueur + 1.0)]])
            avant = np.concatenate([CORPS[2], [20], np.arange(41, 40 + longueur)])
            arbre = a.enraciner([(points, np.concatenate([CORPS[1], np.full(longueur, 0.5)]), avant)], np.array([[0.0, 0, 0]]), np.array([8.0]))
            return int(a.elaguer(arbre, 6).sum())
        self.assertEqual(avec(3), 41)
        self.assertEqual(avec(12), 53)

    def test_adoucir_garde_les_bouts_et_reste_pres_du_releve(self):
        points = np.column_stack([np.arange(30.0), np.arange(30) % 2, np.zeros(30)])
        lisse = a.adoucir(points)
        np.testing.assert_allclose(lisse[[0, -1]], points[[0, -1]])
        self.assertLess(np.abs(np.diff(lisse[5:-5, 1])).max(), 0.1)
        self.assertLessEqual(np.linalg.norm(lisse - points, axis=1).max(), 0.7 + 1e-9)


if __name__ == "__main__":
    unittest.main()

"""Le calage et le tri des faisceaux, vérifiés sur des formes simples. Lancer : python -m unittest test_caler"""
import unittest

import numpy as np
from scipy import ndimage as ndi

import caler as c
import choisir as k


def boule(forme, centre, rayon):
    grille = np.indices(forme) - np.array(centre)[:, None, None, None]
    return ndi.gaussian_filter((np.sqrt((grille**2).sum(axis=0)) < rayon).astype(np.float32), 0.7)


class Caler(unittest.TestCase):
    def test_affine_retrouvee(self):
        points = np.random.default_rng(1).uniform(-50, 50, (12, 3))
        vraie = np.array([[1.1, 0.1, 0, 5], [0, 0.9, 0.05, -3], [0.02, 0, 1.0, 8], [0, 0, 0, 1]])
        np.testing.assert_allclose(c.affine_des_centres(points, c.appliquer(vraie, points), np.ones(12)), vraie, atol=1e-9)

    def test_calage_rigide(self):
        forme = (48, 48, 48)
        blanche = np.maximum(boule(forme, (20, 24, 24), 7), boule(forme, (32, 30, 20), 5))
        decale = np.eye(4)
        decale[:3, 3] = [3, -2, 1]
        masque = np.zeros(forme, bool)
        masque[4:-4, 4:-4, 4:-4] = True
        trouve, avant, apres = c.caler_rigide(blanche * 0.6, masque, decale, blanche, np.eye(4))
        self.assertGreater(apres, max(0.97, avant))
        np.testing.assert_allclose(c.appliquer(trouve @ decale, np.array([[24.0, 24, 24]]))[0], [24, 24, 24], atol=0.5)

    def test_deformation(self):
        forme = (40, 40, 40)
        fixe, mobile = boule(forme, (18, 20, 20), 8), boule(forme, (22, 20, 20), 8)
        u = c.deformer(np.stack([fixe]), np.stack([mobile]), c.PAS_CHAMP_MM)
        la = ndi.map_coordinates(mobile, np.indices(forme) + u / c.PAS_CHAMP_MM, order=1)
        self.assertGreater(c.ressemblance(fixe, la), 0.92)
        self.assertGreater(u[0, 18, 20, 20], 5)  # quatre points de 2 mm vers la droite, à la douceur près

    def test_regions_ramenees_a_celles_de_notre_cerveau(self):
        regions = np.array([1024, 2024, 251, 251, 10, 0])
        gauche = np.array([True, False, True, False, True, True])
        self.assertEqual(c.en_synthseg(regions, gauche).tolist(), [3, 42, 2, 41, 10, 0])


class Trier(unittest.TestCase):
    """Un cerveau de poche : calleux au milieu, tronc en bas, cortex moteur en haut."""

    def setUp(self):
        carte = np.zeros((100, 100, 100), int)
        carte[46:54, 30:70, 58:62] = 253
        carte[44:56, 40:60, 5:35] = 16
        carte[30:40, 45:55, 88:92], carte[60:70, 45:55, 88:92] = 1024, 2024
        carte[20:30, 20:30, 10:20] = 8
        self.regions = k.Regions(carte, np.eye(4), np.eye(4))

    @staticmethod
    def ligne(*places):
        places = np.array(places, float)
        return np.stack([np.concatenate([np.linspace(a, b, 20) for a, b in zip(places, places[1:])])])

    def test_corps_calleux(self):
        self.assertTrue(k.corps_calleux(self.regions, self.ligne([20, 50, 75], [50, 50, 60], [80, 50, 75]))[0])
        self.assertFalse(k.corps_calleux(self.regions, self.ligne([50, 50, 60], [80, 50, 75]))[0])

    def test_voie_motrice(self):
        gauche = self.ligne([35, 50, 86], [40, 52, 50], [47, 55, 30], [47, 55, 8])
        self.assertEqual([bool(k.voie_motrice(self.regions, gauche, cote)[0]) for cote in (1, 2)], [True, False])

    def test_l_arriere_du_tronc_n_est_pas_moteur(self):
        self.assertFalse(k.voie_motrice(self.regions, self.ligne([35, 50, 86], [40, 48, 50], [47, 42, 30], [47, 42, 8]), 1)[0])

    def test_pas_de_detour_par_le_cervelet(self):
        self.assertFalse(k.voie_motrice(self.regions, self.ligne([35, 50, 86], [47, 55, 30], [47, 55, 8], [25, 52, 12], [25, 25, 15]), 1)[0])

    def test_sept_faisceaux(self):
        self.assertEqual(len(k.REGLES), 7)


if __name__ == "__main__":
    unittest.main()

"""Contrôles du tracé des lobes, sur des formes fabriquées."""
import unittest

import numpy as np

import poser as p
import tracer as t
from lignes import DROITE, GAUCHE, Lignes


class Poser(unittest.TestCase):
    def test_chaque_region_est_dans_un_seul_lobe(self):
        toutes = [r for siennes in p.REGIONS.values() for r in siennes]
        self.assertEqual(sorted(toutes), sorted(set(toutes)))
        self.assertEqual(set(range(1, 36)) - set(toutes), {4})  # le corps calleux n'est pas du cortex

    def test_les_deux_cotes_donnent_le_meme_lobe(self):
        self.assertEqual(list(p.en_lobes(np.array([0, 1024, 2024, 1022, 2030, 1011, 2035]))), [0, 1, 1, 2, 3, 4, 5])

    def test_un_point_isole_ne_l_emporte_pas_sur_ses_voisins(self):
        places = np.array([[0.0, 0, 0], *[[1 + 0.01 * i, 0, 0] for i in range(6)]])
        self.assertEqual(list(p.voter(places, np.array([7, 3, 3, 3, 3, 3, 3]), np.array([[0.2, 0, 0]]))), [3])


class Lignes_relevees(unittest.TestCase):
    def test_les_angles_montent_du_bas_vers_le_sommet(self):
        for lignes in (GAUCHE, DROITE):
            self.assertTrue((np.diff([angle for _, angle in lignes.central]) > 0).all())
            self.assertGreater(lignes.central[1][0], lignes.central[-1][0])  # le sillon central recule en montant


class Tracer(unittest.TestCase):
    def test_deux_lobes_se_rejoignent_au_fond_du_sillon(self):
        """Une bande de points : deux sommets, un pli profond au rang 14, un creux léger au rang 8."""
        points = np.array([[i, 0, 0] for i in range(21)])
        creux = np.interp(np.arange(21), [0, 6, 8, 10, 14, 18, 20], [0, 0, 3, 1, 12, 0, 0])
        surs = np.zeros(21, bool)
        surs[[0, 20]] = True
        lobes = t.inonder(creux, t.rangs_voisins(points, (21, 1, 1)), np.where(np.arange(21) < 5, 1, 2), surs)
        self.assertEqual(list(lobes[:14]), [1] * 14)
        self.assertEqual(list(lobes[15:]), [2] * 6)

    def test_la_profondeur_est_nulle_au_sommet_et_grande_dans_un_pli(self):
        plein = np.zeros((40, 40, 40), bool)
        plein[4:36, 4:36, 4:36] = True
        plein[4:20, 19:21, 4:36] = False
        creux = t.profondeur(plein)
        self.assertLess(creux[4, 10, 20], 1.5)
        self.assertGreater(creux[19, 19, 20], 10)

    def test_devant_la_ligne_frontal_derriere_parietal_et_le_reste_ne_change_pas(self):
        lignes = Lignes(20.0, 1, ((30, -60), (30, 120)), ((30, 118), (30, -20)))
        points = np.array([[40, 45, 62], [40, 15, 62], [40, 45, 62], [40, 30, 62]])
        lobes, surs = t.classer(points, np.zeros(4), np.array([p.PARIETAL, p.FRONTAL, p.TEMPORAL, p.FRONTAL]), lignes, np.tile([[1.0], [0], [0]], 4))
        self.assertEqual(list(lobes[:3]), [p.FRONTAL, p.PARIETAL, p.TEMPORAL])
        self.assertEqual(list(surs), [True, True, True, False])


if __name__ == "__main__":
    unittest.main()

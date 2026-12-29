"""Contrôles de la recherche des artères, sur des tubes fabriqués."""
import unittest

import numpy as np

import vaisseaux as v

PAS = 0.5


def tube(forme, places, rayon):
    grille = np.stack(np.indices(forme), axis=-1).astype(float)
    masque = np.zeros(forme, bool)
    for a, b in zip(places[:-1], places[1:]):
        u = b - a
        t = np.clip(((grille - a) @ u) / (u @ u), 0, 1)
        masque |= np.linalg.norm(grille - a - t[..., None] * u, axis=-1) <= rayon
    return masque


FORME = (50, 50, 70)
TRONC = tube(FORME, np.array([[25.0, 25, 2], [25, 25, 66]]), 4)
UNI = np.ones(FORME)
BRANCHE = tube(FORME, np.array([[25.0, 25, 35], [46, 25, 52]]), 2)


class Tubes(unittest.TestCase):
    def test_un_tube_clair_est_mieux_note_qu_une_boule_ou_une_plaque(self):
        image = TRONC.astype(np.float32)
        plaque = np.zeros(FORME, np.float32)
        plaque[24:27] = 1
        note = [v.tubes(i, PAS, (1.0, 2.0), np.ones(FORME, bool))[25, 25, 35] for i in (image, plaque, 1 - image)]
        self.assertGreater(note[0], 0.3)
        self.assertLess(note[1], note[0] / 3)
        self.assertEqual(note[2], 0)

    def test_les_seuils_gardent_un_vaisseau_pale_s_il_touche_un_vaisseau_clair(self):
        carte = np.zeros((30, 10, 10), np.float32)
        carte[2:12, 5, 5], carte[12:20, 5, 5], carte[24:29, 5, 5] = 1, 0.4, 0.4
        garde = v.par_seuils(carte, 0.3, 0.8, 5)
        self.assertTrue(garde[2:20, 5, 5].all())
        self.assertFalse(garde[24:29].any())


class Axes(unittest.TestCase):
    def test_un_tronc_et_sa_branche(self):
        branches, origines = v.axes(TRONC | BRANCHE, UNI, PAS, np.array([[25, 25, 2]]), 4.0)
        self.assertEqual([b.parent for b in branches], [-1, 0])
        self.assertEqual(list(origines), [0, 0])
        milieu = branches[0].places[len(branches[0].places) // 3]
        self.assertLess(np.linalg.norm(milieu[:2] - 25), 1.5)
        self.assertAlmostEqual(float(np.median(branches[0].rayons)), 4 * PAS, delta=0.4)
        self.assertLess(np.median(branches[1].rayons), np.median(branches[0].rayons))

    def test_un_defaut_de_surface_ne_devient_pas_une_branche(self):
        bosse = TRONC.copy()
        bosse[28:31, 25, 40] = True
        self.assertEqual(len(v.axes(bosse, UNI, PAS, np.array([[25, 25, 2]]), 4.0)[0]), 1)

    def test_deux_racines_se_partagent_les_arteres(self):
        deux = tube(FORME, np.array([[10.0, 25, 2], [10, 25, 60]]), 3) | tube(FORME, np.array([[40.0, 25, 2], [40, 25, 60]]), 3)
        self.assertEqual(sorted(v.axes(deux, UNI, PAS, np.array([[10, 25, 2], [40, 25, 2]]), 4.0)[1]), [0, 1])

    def test_l_axe_fait_le_tour_d_une_boucle_dont_les_deux_cotes_se_touchent(self):
        points = np.array([[18.0, 25, 4], [18, 25, 45], [25, 25, 52], [32, 25, 45], [32, 25, 4]])
        boucle, large = tube(FORME, points, 3), tube(FORME, points, 7.2)  # le masque réunit les deux côtés, l'image les distingue
        axe = v.axes(large, np.where(boucle, 3.0, 1.2), PAS, np.array([[18, 25, 4]]), 30.0)[0][0]
        self.assertGreater(axe.places[:, 2].max(), 46)

    def test_lisser_garde_les_bouts(self):
        marches = v.Branche(np.array([[i, i // 3, 0.0] for i in range(40)], float), np.ones(40), -1)
        douce = v.lisser(marches, PAS, 1.5)
        np.testing.assert_allclose(douce.places[[0, -1]], marches.places[[0, -1]], atol=1e-3)
        self.assertLess(np.abs(np.diff(douce.places[8:-8, 1], 2)).max(), 0.1)


if __name__ == "__main__":
    unittest.main()

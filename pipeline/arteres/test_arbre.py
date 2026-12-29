"""Contrôles des noms donnés aux artères et des passages complétés."""
import unittest

import numpy as np

import arbre as a
from vaisseaux import Branche


def ligne(debut, fin, parent=-1, n=21, rayon=1.0):
    return Branche(np.linspace(debut, fin, n).astype(float), np.full(n, rayon), parent)


# Un tronc qui monte jusqu'à 20, puis tourne à droite ; une artère part vers la gauche à 10 ; une petite branche part de l'artère de droite.
COUDE = np.concatenate([np.linspace([0, 0, 0], [0, 0, 20], 21), np.linspace([1, 0, 20], [20, 0, 20], 20)])
ARBRE = [Branche(COUDE, np.ones(len(COUDE)), -1), ligne((0, 0, 10), (-20, 0, 10), 0), ligne((10, 0, 20), (10, 0, 30), 0, 11)]
REPERES = [("droite", (20, 0, 20)), ("gauche", (-20, 0, 10))]


class Noms(unittest.TestCase):
    def setUp(self):
        self.morceaux = a.nommer(ARBRE, REPERES, np.zeros(3))

    def test_le_tronc_s_arrete_ou_les_arteres_se_separent(self):
        self.assertEqual([m.nom for m in self.morceaux], [a.TRONC, "droite", "gauche", "droite"])
        np.testing.assert_allclose(self.morceaux[0].places[-1], [0, 0, 10])
        np.testing.assert_allclose(self.morceaux[1].places[0], [0, 0, 10])

    def test_le_chemin_du_sang_continue_d_un_morceau_a_l_autre(self):
        self.assertEqual([round(m.depart) for m in self.morceaux], [0, 10, 10, 30])

    def test_un_repere_trop_loin_ne_nomme_rien(self):
        self.assertEqual({m.nom for m in a.nommer(ARBRE, [("ailleurs", (90, 0, 0))], np.zeros(3))}, {a.TRONC})

    def test_un_seul_nom_couvre_tout_son_arbre(self):
        self.assertEqual({m.nom for m in a.nommer(ARBRE, REPERES[:1], np.zeros(3))}, {"droite"})


class Branches(unittest.TestCase):
    def test_la_seconde_artere_d_une_reunion_va_vers_la_jonction(self):
        remise = a.retourner(ARBRE, (-20, 0, 10))
        seconde = next(b for b in remise if b.places[0].tolist() == [-20, 0, 10])
        self.assertEqual(seconde.parent, -1)
        np.testing.assert_allclose(seconde.places[-1], [0, 0, 10])

    def test_une_fin_qui_rejoint_une_autre_artere_n_est_pas_coupee(self):
        remise = a.retourner(ARBRE, (-20, 0, 10))
        rognee = a.rogner(remise, [b.places[:, 0] < -5 for b in remise])
        seconde = next(b for b in rognee if b.places[0].tolist() == [-20, 0, 10])
        np.testing.assert_allclose(seconde.places[-1], [0, 0, 10])

    def test_une_seconde_artere_suivie_en_deux_morceaux_redevient_une_seule(self):
        # L'artère de gauche passe par (-10, 0, 10) puis descend ; une branche plus longue l'a prolongée tout droit, et porte elle-même un rameau.
        suivies = [*ARBRE[:2], ligne((-10, 0, 10), (-10, 0, -5), 1, 16), ligne((-15, 0, 10), (-15, 8, 10), 1, 9)]
        remise = a.retourner(suivies, (-10, 0, -5))
        seconde = next(k for k, b in enumerate(remise) if b.places[0].tolist() == [-10, 0, -5])
        np.testing.assert_allclose(remise[seconde].places[-1], [0, 0, 10])
        self.assertLessEqual(np.linalg.norm(np.diff(remise[seconde].places, axis=0), axis=1).max(), 1.01)
        droite = next(k for k, b in enumerate(remise) if b.places[-1].tolist() == [-20, 0, 10])
        self.assertEqual(remise[droite].parent, seconde)
        rameau = next(b for b in remise if b.places[-1].tolist() == [-15, 8, 10])
        self.assertEqual(rameau.parent, droite)
        self.assertTrue(all(b.parent < k for k, b in enumerate(remise)))

    def test_retourner_refuse_un_repere_sans_artere(self):
        with self.assertRaises(ValueError):
            a.retourner(ARBRE, (90, 0, 0))

    def test_une_fin_hors_du_cerveau_est_coupee_mais_pas_avant_une_autre_branche(self):
        dehors = [b.places[:, 0] < 5 for b in ARBRE]
        rognee = a.rogner(ARBRE, dehors)
        self.assertEqual(rognee[0].places[-1].tolist(), [10, 0, 20])  # la troisième branche part d'ici
        self.assertEqual(len(rognee[1].places), 21)
        self.assertEqual(len(rognee[2].places), 11)  # aucune partie dans le cerveau : rien ne dit où couper


class Passages(unittest.TestCase):
    def test_un_passage_complete_part_et_arrive_dans_le_sens_des_arteres(self):
        amont = a.Morceau("x", np.linspace([0.0, 0, 0], [10, 0, 0], 11), np.full(11, 1.0), 5.0)
        aval = a.Morceau("y", np.linspace([16.0, 0, 6], [16, 0, 16], 11), np.full(11, 2.0), 0.0)
        lien = a.relier(amont, aval)
        self.assertTrue(lien.complete)
        self.assertEqual((lien.nom, lien.depart), ("y", 15.0))
        np.testing.assert_allclose(lien.places[[0, -1]], [[10, 0, 0], [16, 0, 6]])
        sens = np.diff(lien.places, axis=0)
        self.assertGreater(sens[0, 0], 5 * abs(sens[0, 2]))
        self.assertGreater(sens[-1, 2], 5 * abs(sens[-1, 0]))

    def test_points_reguliers(self):
        m = a.en_pas(a.Morceau("x", np.array([[0.0, 0, 0], [1, 0, 0], [10, 0, 0]]), np.array([1.0, 1, 2]), 0.0), 2.0)
        np.testing.assert_allclose(np.diff(m.places[:, 0]), 2)
        self.assertAlmostEqual(m.rayons[-1], 2)


if __name__ == "__main__":
    unittest.main()

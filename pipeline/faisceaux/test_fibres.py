"""Le suivi des fibres, vérifié sur des champs dont on connaît la réponse. Lancer : python -m unittest test_fibres"""
import unittest

import numpy as np

import fibres as f


def champ(direction, forme=(40, 40, 40), force=0.6):
    """Un champ de points de 1 mm, dont la direction dépend de la place."""
    grille = np.stack(np.meshgrid(*[np.arange(n, dtype=float) for n in forme], indexing="ij"), axis=-1)
    v = direction(grille)
    return f.Champ(v / np.linalg.norm(v, axis=-1, keepdims=True), np.full(forme, force), np.eye(4))


class Suivre(unittest.TestCase):
    def test_droite(self):
        droit = champ(lambda g: np.broadcast_to([1.0, 0, 0], g.shape))
        fibre, = f.suivre(droit, [[20, 20, 20]])
        self.assertLess(np.ptp(fibre[:, 1:], axis=0).max(), 1e-3)
        self.assertGreater(f.longueur(fibre), 35)

    def test_le_signe_des_directions_ne_compte_pas(self):
        hasard = np.random.default_rng(1).choice([-1.0, 1.0], (40, 40, 40, 1))
        melange = champ(lambda g: np.broadcast_to([1.0, 0, 0], g.shape) * hasard)
        fibre, = f.suivre(melange, [[20, 20, 20]])
        self.assertGreater(f.longueur(fibre), 35)

    def test_cercle(self):
        tour = champ(lambda g: np.stack([-(g[..., 1] - 20), g[..., 0] - 20 + 1e-6, np.zeros(g.shape[:3])], axis=-1))
        fibre, = f.suivre(tour, [[32, 20, 20]])
        self.assertLess(np.abs(np.hypot(fibre[:, 0] - 20, fibre[:, 1] - 20) - 12).max(), 0.3)

    def test_arret_hors_de_la_matiere_blanche(self):
        droit = champ(lambda g: np.broadcast_to([1.0, 0, 0], g.shape))
        droit.force[30:] = 0.05
        fibre, = f.suivre(droit, [[20, 20, 20]])
        self.assertLess(fibre[:, 0].max(), 30.5)

    def test_zone_interdite(self):
        droit = champ(lambda g: np.broadcast_to([1.0, 0, 0], g.shape))
        fibre, = f.suivre(droit, [[20, 20, 20]], lambda p: p[:, 0] < 25)
        self.assertLess(fibre[:, 0].max(), 25)

    def test_virage_trop_brusque(self):
        coude = champ(lambda g: np.where(g[..., :1] < 25, [1.0, 0, 0], [0, 1.0, 0]))
        fibre, = f.suivre(coude, [[20, 20, 20]])
        self.assertLess(np.ptp(fibre[:, 1]), 3)


class Trier(unittest.TestCase):
    def setUp(self):
        base = np.column_stack([np.linspace(0, 30, 16), np.zeros(16), np.zeros(16)])
        self.paquet = np.stack([base + [0, e, 0] for e in np.linspace(0, 3, 13)])

    def test_points_a_distances_egales(self):
        fibre = f.en_points(np.array([[0.0, 0, 0], [1, 0, 0], [10, 0, 0]]), 11)
        np.testing.assert_allclose(np.diff(fibre[:, 0]), 1)

    def test_sens_commun(self):
        melange = self.paquet.copy()
        melange[::2] = melange[::2, ::-1]
        self.assertTrue((f.orienter(melange, self.paquet[0])[:, 0, 0] == 0).all())

    def test_une_fibre_isolee_disparait(self):
        avec = np.concatenate([self.paquet, self.paquet[:1] + [0, 0, 25]])
        self.assertEqual(len(f.sans_isolees(avec, 2.0, 3)), len(self.paquet))

    def test_fibres_bien_reparties(self):
        choix = f.etaler(self.paquet, 3)[:, 0, 1]
        self.assertEqual((choix.min(), choix.max(), len(choix)), (0, 3, 3))


class Ranger(unittest.TestCase):
    def test_adoucir_efface_un_angle_et_garde_les_bouts(self):
        angle = np.array([[0.0, 0, 0], [20, 0, 0], [20, 20, 0]])
        douce = f.adoucir(angle, 2.5)
        np.testing.assert_allclose([douce[0], douce[-1]], [angle[0], angle[-1]], atol=1e-6)
        sens = np.diff(douce, axis=0)
        sens /= np.linalg.norm(sens, axis=1, keepdims=True)
        self.assertGreater((sens[1:] * sens[:-1]).sum(axis=1).min(), np.cos(np.radians(12)))
        self.assertLess(np.linalg.norm(douce - [20, 0, 0], axis=1).min(), 3)

    def test_adoucir_ne_change_pas_une_droite(self):
        droite = np.array([[0.0, 0, 0], [30, 0, 0]])
        self.assertLess(np.abs(f.adoucir(droite, 2.5)[:, 1:]).max(), 1e-9)

    def test_pres_du_milieu_ecarte_un_detour_seulement_dans_la_partie_choisie(self):
        fibres = np.stack([np.column_stack([np.full(20, d), np.zeros(20), -np.arange(20.0)]) for d in (-1.0, 0, 1, 0, 0)])
        fibres[3, 2, 0] = 30  # en haut : la voie motrice s'ouvre en éventail
        fibres[4, 15, 0] = 30  # en bas : un autre chemin
        self.assertEqual(len(f.pres_du_milieu(fibres, 0.5, 8)), 4)


if __name__ == "__main__":
    unittest.main()

"""Tests des canaux : lecture d'une structure, axe du passage, membrane, filtre, surface. Lancer depuis ce dossier : python -m unittest test_canaux"""
import gzip
import json
import tempfile
import unittest
from pathlib import Path

import numpy as np

import atomes as at
import canaux

FILTRE = Path(__file__).resolve().parents[2] / "packages/scenes/src/canaux/filtre.json"
CHAMPS = ["group_PDB", "type_symbol", "label_atom_id", "label_comp_id", "auth_asym_id", "auth_seq_id", "Cartn_x", "Cartn_y", "Cartn_z"]


def proteine(places, residus, chaines, numeros, noms=None):
    n = len(places)
    return at.Atomes(np.asarray(places, float), np.full(n, "C"), np.asarray(noms or ["CA"] * n), np.asarray(residus), np.asarray(numeros), np.asarray(chaines))


def anneau(rayon, hauteurs, axe):
    """Quatre copies d'une même tige, rangées autour d'un axe penché."""
    u = axe / np.linalg.norm(axe)
    a = np.cross(u, [1.0, 0, 0])
    a /= np.linalg.norm(a)
    b = np.cross(u, a)
    lignes = [(rayon * (np.cos(k * np.pi / 2) * a + np.sin(k * np.pi / 2) * b) + h * u, "ABCD"[k], i) for k in range(4) for i, h in enumerate(hauteurs)]
    places, chaines, numeros = zip(*lignes)
    return proteine(places, ["LEU"] * len(lignes), chaines, numeros)


class Lecture(unittest.TestCase):
    def test_ni_hydrogene_ni_molecules_ajoutees(self):
        lignes = ["ATOM C CA GLY A 1 1.0 2.0 3.0", "ATOM H HA GLY A 1 9 9 9", 'ATOM O "O5\'" GLY A 2 4 5 6', "HETATM K K K E 1 0 0 0"]
        texte = "loop_\n" + "".join(f"_atom_site.{c}\n" for c in CHAMPS) + "\n".join(lignes) + "\n#\nATOM apres la table\n"
        with tempfile.TemporaryDirectory() as dossier:
            chemin = Path(dossier) / "essai.cif.gz"
            with gzip.open(chemin, "wt", encoding="utf8") as f:
                f.write(texte)
            lu = at.lire(chemin)
        self.assertEqual(lu.noms.tolist(), ["CA", "O5'"])
        np.testing.assert_allclose(lu.places, [[1, 2, 3], [4, 5, 6]])

    def test_un_motif_absent_arrete_tout(self):
        p = proteine(np.zeros((3, 3)), ["GLY", "TYR", "GLY"], ["A"] * 3, [7, 8, 9])
        self.assertEqual(at.chercher(p, "A", ("TYR", "GLY")), 8)
        with self.assertRaises(ValueError):
            at.chercher(p, "A", ("THR", "VAL"))
        with self.assertRaises(ValueError):
            at.centre_de(p, "A", [7, 12])


class Pose(unittest.TestCase):
    def test_un_passage_penche_devient_vertical(self):
        p = anneau(8.0, np.arange(-20, 21, 2.0), np.array([0.3, 0.8, -0.5]))
        droit = at.redresser(p, *at.axe_de_symetrie(p, ["ABCD"]))
        np.testing.assert_allclose(np.hypot(droit.places[:, 0], droit.places[:, 2]), 8.0, atol=1e-6)
        distances = lambda q: np.linalg.norm(q[:, None] - q[None], axis=-1)
        np.testing.assert_allclose(distances(droit.places), distances(p.places), atol=1e-6)  # posée, jamais déformée

    def test_des_copies_sans_axe_commun_sont_refusees(self):
        with self.assertRaises(ValueError):
            at.axe_de_symetrie(proteine(np.random.default_rng(3).normal(size=(40, 3)) * 20, ["LEU"] * 40, list("ABCD") * 10, np.repeat(np.arange(10), 4)), ["ABCD"])

    def test_la_membrane_est_au_milieu_des_residus_gras(self):
        h = np.arange(-60.0, 61, 1.5)
        p = proteine(np.column_stack([h * 0, h, h * 0]), np.where(np.abs(h - 12) < 15, "LEU", "LYS"), ["A"] * len(h), np.arange(len(h)))
        self.assertAlmostEqual(at.milieu_membrane(p, h), 12, delta=1.5)


class Surface(unittest.TestCase):
    def test_une_bulle_fermee_disparait_et_un_passage_reste(self):
        cote = np.arange(-8, 9, 1.5)
        bloc = np.stack(np.meshgrid(cote, cote, cote, indexing="ij"), -1).reshape(-1, 3)
        plein = lambda places, point: (lambda champ, coin: champ[tuple(np.round((np.array(point) - coin) / canaux.PAS).astype(int))] >= np.log1p(1))(*canaux.forme_pleine(places))
        bulle = bloc[np.linalg.norm(bloc, axis=1) > 5]
        tunnel = bloc[np.hypot(bloc[:, 0], bloc[:, 2]) > 5]
        self.assertTrue(plein(bulle, (0, 0, 0)))
        self.assertFalse(plein(tunnel, (0, 0, 0)))

    def test_le_lipide_a_la_tete_en_haut(self):
        l = canaux.lipide()
        self.assertGreater(l[:3, 1].min(), l[3:, 1].max())


class Filtre(unittest.TestCase):
    def setUp(self):
        self.donnees = json.loads(FILTRE.read_text(encoding="utf8"))

    def test_quatre_places_regulieres_au_milieu_des_oxygenes(self):
        ions = np.array(self.donnees["ions"]) * canaux.UNITE
        self.assertEqual(len(ions), 4)
        for ecart in np.diff(ions):
            self.assertAlmostEqual(ecart, 3.0, delta=0.4)  # Å : ce que mesurent les études (S129)
        oxygenes = np.array([a[:3] for a in self.donnees["atomes"] if a[3] == "O"]) * canaux.UNITE
        for y in ions:  # chaque ion est tenu par huit oxygènes, à près de 3 Å
            proches = np.sort(np.linalg.norm(oxygenes - [0, y, 0], axis=1))[:8]
            self.assertLess(proches.max(), 3.6)
            self.assertGreater(proches.min(), 2.2)

    def test_quatre_cotes_semblables(self):
        places = np.array([a[:3] for a in self.donnees["atomes"]])
        self.assertEqual(len(places) % 4, 0)
        np.testing.assert_allclose(places[:, [0, 2]].mean(axis=0), 0, atol=2e-3)


if __name__ == "__main__":
    unittest.main()

import json
import random
import tempfile
import unittest
import zipfile
from pathlib import Path

import groupes as g
import lire


def tirer(moyenne, ecart, nombre, graine):
    hasard = random.Random(graine)
    return [hasard.gauss(moyenne, ecart) for _ in range(nombre)]


FEMMES, HOMMES = tirer(1130, 87, 4000, 1), tirer(1270, 100, 4000, 2)

FEUILLE = '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>{}</sheetData></worksheet>'
CLASSEUR = ('<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            '<sheets><sheet name="Autre" sheetId="1" r:id="rId7"/><sheet name="GlobalVariables-W1" sheetId="2" r:id="rId3"/></sheets></workbook>')
LIENS = ('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId7" Target="worksheets/sheet1.xml"/>'
         '<Relationship Id="rId3" Target="worksheets/sheet2.xml"/></Relationships>')


def ecrire_dallas(dossier: Path) -> tuple[str, str]:
    textes = "".join(f"<si><t>{t}</t></si>" for t in ("S#", lire.MESURE))
    lignes = ('<row><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>'
              '<row><c r="A2"><v>12</v></c><c r="C2"><v>1100000</v></c></row><row><c r="A3"><v>13</v></c></row>')  # la colonne B n'existe pas : les cases vides sont absentes du fichier
    with zipfile.ZipFile(dossier / "t.xlsx", "w") as z:
        z.writestr("xl/workbook.xml", CLASSEUR)
        z.writestr("xl/_rels/workbook.xml.rels", LIENS)
        z.writestr("xl/sharedStrings.xml", f'<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">{textes}</sst>')
        z.writestr("xl/worksheets/sheet1.xml", FEUILLE.format(""))
        z.writestr("xl/worksheets/sheet2.xml", FEUILLE.format(lignes))
    (dossier / "p.tsv").write_text("participant_id\tAgeMRI_W1\tSex\nsub-12\t45\tf\nsub-13\t60\tm\n", encoding="utf-8")
    return str(dossier / "p.tsv"), str(dossier / "t.xlsx")


class Lecture(unittest.TestCase):
    def test_seuls_le_sexe_l_age_et_le_volume_sont_gardes(self):
        with tempfile.TemporaryDirectory() as d:
            p, v = Path(d) / "p.tsv", Path(d) / "v.tsv"
            p.write_text("participant_id\tage\tsex\tIST_intelligence_total\treligious_now\nsub-1\t22.5\tfemale\t200\tyes\nsub-2\tn/a\tmale\t180\tno\n", encoding="utf-8")
            v.write_text(f"Measure:volume\tAutre\t{lire.MESURE}\nsub-2\t1\t1200000\nsub-1\t1\t1100000\n", encoding="utf-8")
            personnes, incompletes = lire.lire_aomic(str(p), str(v))
        self.assertEqual(lire.Personne._fields, ("sexe", "age", "volume"))
        self.assertEqual((personnes, incompletes), ([("femmes", 22.5, 1100.0)], 1))  # mm³ en cm³ ; sans âge, la fiche est écartée

    def test_une_feuille_excel_se_lit_par_son_nom_meme_avec_des_cases_vides(self):
        with tempfile.TemporaryDirectory() as d:
            participants, classeur = ecrire_dallas(Path(d))
            self.assertEqual(lire.lire_dallas(participants, classeur), ([("femmes", 45.0, 1100.0)], 1))
            with self.assertRaisesRegex(ValueError, "Feuille absente"):
                lire.feuille(classeur, "Absente")


class Groupes(unittest.TestCase):
    def test_une_mesure_aberrante_est_ecartee_les_autres_restent(self):
        self.assertEqual(len(g.sans_erreurs([*FEMMES, 2500.0, 100.0])), len(FEMMES))

    def test_la_courbe_vaut_tout_le_groupe_et_culmine_a_la_moyenne(self):
        courbe = g.densite(FEMMES)
        self.assertAlmostEqual(sum(courbe) * g.AXE["pas"], 1, places=2)
        self.assertAlmostEqual(g.points()[courbe.index(max(courbe))], 1130, delta=25)

    def test_la_taille_du_groupe_ne_change_pas_la_hauteur(self):
        self.assertAlmostEqual(max(g.densite(FEMMES)), max(g.densite(FEMMES[:1000])), delta=0.0004)

    def test_le_recouvrement_suit_la_valeur_connue(self):
        self.assertAlmostEqual(g.recouvrement(FEMMES, HOMMES), 45, delta=3)  # deux cloches à 1,5 écart-type : 45 %
        self.assertAlmostEqual(g.recouvrement(FEMMES, FEMMES), 100, delta=1)

    def test_les_extremes_ne_designent_personne_et_la_moyenne_ne_bouge_pas(self):
        reunis = g.extremes_reunis(HOMMES)
        self.assertEqual((len(reunis), reunis.count(min(reunis)), reunis.count(max(reunis))), (len(HOMMES), 5, 5))
        self.assertGreater(min(reunis), min(HOMMES))
        self.assertAlmostEqual(sum(reunis), sum(HOMMES), places=3)

    def test_les_pourcentages_montent_et_suivent_le_groupe(self):
        sous = g.dessous(HOMMES)
        self.assertEqual(sous, sorted(sous))
        for x, part in list(zip(g.points(), sous))[::5]:
            self.assertAlmostEqual(100 * sum(v < x for v in HOMMES) / len(HOMMES), part, delta=2)

    def test_zero_et_cent_ne_se_disent_que_hors_du_groupe(self):
        groupe = [900.0] + [1200.0] * 500 + [1500.0]
        par_volume = dict(zip(g.points(), g.dessous(groupe)))
        self.assertEqual([par_volume[x] for x in (890, 1000, 1400, 1510)], [0, 1, 99, 100])


class Publie(unittest.TestCase):
    """Le fichier du site : des groupes, jamais une personne, et des chiffres en accord avec l'étude britannique déjà citée."""
    resume = json.loads((Path(__file__).parents[2] / "packages/content/eclairages/groupes.json").read_text(encoding="utf-8"))

    def test_il_ne_contient_que_des_groupes(self):
        self.assertEqual(set(self.resume), {"axe", "etudes"})
        for e in self.resume["etudes"]:
            self.assertEqual(set(e), {"id", "ages", "ecart", "recouvrement", "femmes", "hommes"})
            for s in ("femmes", "hommes"):
                self.assertEqual(set(e[s]), {"nombre", "ecartes", "moyenne", "forme", "dessous"})
                self.assertEqual({len(e[s]["forme"]), len(e[s]["dessous"])}, {len(g.points())})
                self.assertGreater(e[s]["nombre"], 100)

    def test_l_ecart_moyen_reste_proche_du_chiffre_publie(self):
        for e in self.resume["etudes"]:
            self.assertAlmostEqual(e["ecart"], 10.6, delta=2)  # Ritchie et al., 2018 : 10,6 %
            self.assertGreater(e["recouvrement"], 40)


if __name__ == "__main__":
    unittest.main()

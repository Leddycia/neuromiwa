"""De l'angiographie d'une personne vivante aux grandes artères de notre cerveau.

Usage : python arteres.py <dossier Lausanne> <synthseg_1.0.h5> <pieces.npz> <cartes.npz> <arteres.json>
Écrit l'axe et l'épaisseur des artères dans le repère de la scène, et affiche les contrôles. Une à deux minutes, plus deux la première fois.
"""
import base64
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import nibabel as nib
import numpy as np
from scipy import ndimage as ndi

sys.path[1:1] = [str(Path(__file__).resolve().parents[1] / d) for d in ("cerveau", "faisceaux")]
import arbre as a  # noqa: E402
import caler as c  # noqa: E402
import situer as s  # noqa: E402
import vaisseaux as v  # noqa: E402
from reseau import ETIQUETTES  # noqa: E402

NOM = "sub-001_ses-20101222"
PAS_MM = 0.5
TAILLES_MM = (0.6, 1.0, 1.6, 2.4)
CLAIR = 1.35  # fois plus clair que les tissus voisins : seuls ces points peuvent être du sang
SEUILS = (0.06, 0.35, 60)
AUTOUR_MM = 16.0  # plus loin du cerveau, ce sont les artères du cou et du cuir chevelu
HORS_DU_CERVEAU_MM = 4.0
FIN_HORS_DU_CERVEAU_MM = 2.0
LONGUEUR_MIN_MM = 5.0
LISSAGE_MM = 1.0
PAS_LIVRE_MM = 1.3
PAS_FICHIER_MM = 0.005
RAYON_MIN_MM = 0.4
BORD = 30
ENSEMBLE = "arteres"  # les troncs communs, montrés avec tout l'arbre

# Repérés à l'œil dans l'image de cette personne, en mm. Un départ par artère qui arrive du bas, ou par morceau isolé.
DEPARTS = {"carotide-droite": (20, 14, -24), "carotide-gauche": (-26, 7, -25), "vertebrale-droite": (22, -5, -34), "vertebrale-gauche": (-27, -10, -36)}
SUITES = {"droite": (-1.6, 29.4, 22), "gauche": (-2.1, 31.4, 22)}  # au-dessus des sinus, l'air efface le signal : les deux artères antérieures reprennent ici
AVANT_LE_VIDE = {"droite": (2, 28, 14), "gauche": (-7, 27, 14)}
BOUTS = [("artere-cerebrale-moyenne-droite", (57, -8, 36)), ("artere-cerebrale-moyenne-gauche", (-66, -31, 40)), ("arteres-cerebrales-anterieures", AVANT_LE_VIDE["droite"]), ("arteres-cerebrales-anterieures", AVANT_LE_VIDE["gauche"]),
         ("arteres-cerebrales-anterieures", (-3, 45, 44)), ("artere-cerebrale-posterieure-droite", (11, -36, 24)), ("artere-cerebrale-posterieure-droite", (6, 6, 10)), ("artere-cerebrale-posterieure-gauche", (-17, -44, 28))]


def egaliser(image: np.ndarray) -> np.ndarray:
    """Clarté de chaque point, rapportée à celle des tissus qui l'entourent."""
    tete = ndi.binary_fill_holes(ndi.binary_opening(image > np.percentile(image, 50) * 0.45, iterations=2))
    tissus = np.minimum(image, np.percentile(image[tete], 95)) * tete
    etendue = (24, 24, 12)
    fond = ndi.gaussian_filter(tissus, etendue) / np.maximum(ndi.gaussian_filter(tete.astype(np.float32), etendue), 0.05)
    return np.where(tete, image / np.maximum(fond, np.percentile(fond[tete], 5) * 0.5), 0).astype(np.float32)


def distance_au_cerveau(forme, affine: np.ndarray, vers_t1: np.ndarray, t1: dict[str, np.ndarray]) -> np.ndarray:
    """En mm, négative dedans."""
    petit = [n // 2 + 1 for n in forme]
    places = c.appliquer(np.linalg.inv(t1["affine"]) @ vers_t1 @ affine, np.indices(petit).reshape(3, -1).T * 2)
    cerveau = ndi.map_coordinates(1 - t1["cartes"][0].astype(np.float32) / 255, places.T, order=1).reshape(petit) > 0.5
    cerveau = ndi.binary_closing(np.pad(cerveau, 6), iterations=5)[6:-6, 6:-6, 6:-6]
    d = (ndi.distance_transform_edt(~cerveau) - ndi.distance_transform_edt(cerveau)) * 2 * PAS_MM
    return ndi.map_coordinates(d.astype(np.float32), np.indices(forme).reshape(3, -1) / 2, order=1).reshape(forme)


def suivre(note: np.ndarray, clarte: np.ndarray, distance: np.ndarray, affine: np.ndarray) -> list[a.Morceau]:
    """Les artères de l'image, nommées, avec les deux courts passages que l'image a perdus."""
    masque = v.par_seuils(np.where(distance < AUTOUR_MM, note, 0), *SEUILS)
    morceaux, _ = ndi.label(masque, np.ones((3, 3, 3)))
    en_mm, en_rangs = (lambda x: x * PAS_MM + affine[:3, 3]), (lambda x: np.round((np.array(x) - affine[:3, 3]) / PAS_MM).astype(int))

    def autour(repere) -> int:
        k = en_rangs(repere)
        bloc = morceaux[tuple(slice(max(i - 3, 0), i + 4) for i in k)]
        trouve = np.bincount(bloc[bloc > 0]) if (bloc > 0).any() else np.array([0])
        if trouve.max() == 0:
            raise ValueError(f"aucune artère près du repère {repere}")
        return int(trouve.argmax())

    def arbre(racines, departs, seconde=None):
        branches, origines = v.axes(morceaux == autour(racines[0]), clarte, PAS_MM, np.array([en_rangs(r) for r in racines]), LONGUEUR_MIN_MM)
        meres = {b.parent for b in branches}
        # Une petite branche sans suite, loin du cerveau, mène au cou ou au visage.
        utiles = [n for n, b in enumerate(branches) if n in meres or b.parent < 0 or np.median(distance[tuple(b.places.astype(int).T)]) < HORS_DU_CERVEAU_MM]
        rang = {n: i for i, n in enumerate(utiles)}
        entieres = [v.Branche(en_mm(branches[n].places), branches[n].rayons, rang.get(branches[n].parent, -1)) for n in utiles]
        if seconde:
            entieres = a.retourner(entieres, seconde)
        proches = [distance[tuple(en_rangs(b.places).T)] < FIN_HORS_DU_CERVEAU_MM for b in entieres]
        gardees = [v.lisser(b, PAS_MM, LISSAGE_MM) for b in a.rogner(entieres, proches)]
        return a.nommer(gardees, BOUTS, np.array([departs[origines[n]] for n in utiles]))

    base = [*arbre([DEPARTS["carotide-droite"]], [0.0]), *arbre([DEPARTS["carotide-gauche"]], [0.0]),
            *arbre([DEPARTS["vertebrale-gauche"]], [0.0], DEPARTS["vertebrale-droite"])]

    def qui_finit(repere):
        return min(base, key=lambda m: np.linalg.norm(m.places[-1] - repere))
    cotes = ("droite", "gauche")
    amonts = [qui_finit(AVANT_LE_VIDE[x]) for x in cotes]
    provisoires = arbre([SUITES[x] for x in cotes], [0.0, 0.0])
    liens = []
    for x, amont in zip(cotes, amonts):
        aval = min(provisoires, key=lambda m: np.linalg.norm(m.places[0] - SUITES[x]))
        liens.append(a.relier(amont, aval))
    departs = [lien.depart + float(a.chemin(lien.places)[-1]) for lien in liens]
    morceaux_nommes = base + liens + arbre([SUITES[x] for x in cotes], departs)
    absents = {nom for nom, _ in BOUTS} - {m.nom for m in morceaux_nommes}
    if absents:
        raise ValueError(f"artères attendues, mais absentes : {sorted(absents)}")
    return morceaux_nommes


def poser(m: a.Morceau, aller, centre: np.ndarray, fonds) -> tuple[dict, np.ndarray]:
    """Un morceau prêt pour la scène, et la distance de ses points à la surface de notre cerveau (positive dedans)."""
    places = aller(m.places)
    x, y, z = (places - centre).T
    scene = np.column_stack([x, z, -y, np.maximum(m.rayons, RAYON_MIN_MM)])  # la scène a Y vers le haut et regarde vers -Z
    livre = {"artere": ENSEMBLE if m.nom == a.TRONC else m.nom, "depart_mm": round(m.depart, 1), **({"complete": True} if m.complete else {}),
             "points": base64.b64encode(np.rint(scene / PAS_FICHIER_MM).astype("<i2").tobytes()).decode()}
    return livre, fonds(places)


def resumer(morceaux: list[a.Morceau], fonds: list[np.ndarray]) -> dict[str, dict]:
    bilan = {}
    for nom in dict.fromkeys(m.nom for m in morceaux):
        siens = [(m, f) for m, f in zip(morceaux, fonds) if m.nom == nom]
        rayons, places = np.concatenate([m.rayons for m, _ in siens]), np.concatenate([f for _, f in siens])
        bilan[nom] = {"morceaux": len(siens), "longueur_mm": round(sum(float(a.chemin(m.places)[-1]) for m, _ in siens)),
                      "rayons_mm": [round(float(r), 2) for r in (rayons.min(), np.median(rayons), rayons.max())],
                      "sous_la_surface_max_mm": round(float(places.max()), 1), "hors_du_cerveau_max_mm": round(float(-places.min()), 1)}
    return bilan


def main():
    lausanne, poids, pieces, cartes, sortie = (Path(x) for x in sys.argv[1:6])
    angio, t1 = (s.regions(lausanne / f"{NOM}_{x}.nii.gz", poids, lausanne / "derive" / f"regions-{x}.npz") for x in ("angio", "T1w"))
    nos_pieces, nos_cartes = np.load(pieces), np.load(cartes)["cartes"].astype(np.float32) / 255
    un_mm = nos_pieces["affine"].copy()
    un_mm[:3, :3], un_mm[:3, 3] = un_mm[:3, :3] * 2, c.appliquer(nos_pieces["affine"], np.array([[0.5, 0.5, 0.5]]))[0]

    def chercher():
        image, affine = s.en_points_de(nib.load(lausanne / f"{NOM}_angio.nii.gz"), PAS_MM, 3)
        clarte = egaliser(image)
        return affine, clarte, v.tubes(clarte, PAS_MM, TAILLES_MM, clarte > CLAIR) * np.clip(clarte - 1.2, 0, 1)
    with ThreadPoolExecutor(3) as ensemble:  # trois calculs qui n'attendent rien l'un de l'autre
        a_caler, a_chercher = ensemble.submit(s.caler, angio, t1), ensemble.submit(chercher)
        a_deformer = ensemble.submit(c.superposer, c.par_groupes(t1["cartes"].astype(np.float32) / 255, ETIQUETTES), t1["affine"], c.par_groupes(nos_cartes, ETIQUETTES), un_mm)
        (vers_t1, calage), (affine, clarte, note), (vers_nous, controles) = a_caler.result(), a_chercher.result(), a_deformer.result()

    morceaux = [a.en_pas(m, PAS_LIVRE_MM) for m in suivre(note, np.maximum(clarte, 0.1), distance_au_cerveau(clarte.shape, affine, vers_t1, t1), affine)]
    dedans = nos_cartes[0] < 0.5
    profondeur = ndi.distance_transform_edt(np.pad(dedans, BORD)) - ndi.distance_transform_edt(~np.pad(dedans, BORD))

    def fonds(places):
        return ndi.map_coordinates(profondeur, c.appliquer(np.linalg.inv(un_mm), places).T + BORD, order=1, mode="nearest")
    poses = [poser(m, lambda p: vers_nous(c.appliquer(vers_t1, p)), nos_pieces["centre"], fonds) for m in morceaux]
    sortie.write_text(json.dumps({"pas_mm": PAS_FICHIER_MM, "morceaux": [livre for livre, _ in poses]}, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print("RAPPORT " + json.dumps({"calage": calage, **controles, "arteres": resumer(morceaux, [f for _, f in poses]), "octets": sortie.stat().st_size}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

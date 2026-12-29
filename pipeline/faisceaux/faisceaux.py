"""De l'IRM de diffusion d'une personne vivante aux grands faisceaux de notre cerveau.

Usage : python faisceaux.py <dossier AOMIC> <pieces.npz> <cartes.npz> <faisceaux.json>
Écrit les faisceaux dans le repère de la scène et affiche les contrôles. Moins de deux minutes.
"""
import base64
import json
import sys
from pathlib import Path

import nibabel as nib
import numpy as np
from scipy import ndimage as ndi

sys.path.insert(1, str(Path(__file__).resolve().parents[1] / "cerveau"))
import caler as c  # noqa: E402
import choisir as k  # noqa: E402
import fibres as f  # noqa: E402
from reseau import ETIQUETTES  # noqa: E402

SUJET = "sub-0001"
FA_DEPART = 0.25
LONGUEUR_MIN_MM = 35.0
POINTS_SUIVI, POINTS_LIVRES = 48, 24
LOT = 20_000
PAS_FICHIER_MM = 0.005  # précision du fichier : des entiers de 16 bits, jusqu'à 163 mm du centre
SOUS_LA_SURFACE_MM = 1.0  # une fibre s'arrête juste avant la surface du cerveau
# Nombre de fibres dessinées. Une fibre du dessin en représente des centaines de milliers : ce n'est pas un comptage.
NOMBRES = {"corps-calleux": 220, "voie-motrice": 60, "faisceau-arque": 50, "cingulum": 50}
# Une fibre est gardée si assez d'autres suivent le même chemin : distance moyenne en mm, part des fibres comparées.
VOISINAGE = {"corps-calleux": (8.0, 0.012), "voie-motrice": (5.0, 0.06), "faisceau-arque": (7.0, 0.05), "cingulum": (6.0, 0.05)}
ADOUCI_MM = 2.5
TRONC = (0.55, 8.0)  # dans le tronc cérébral, la voie motrice est serrée : une fibre qui s'en écarte de plus de 8 mm suit un autre chemin
FIBRES_COMPAREES = 900  # chacune est comparée à toutes les autres


def famille(nom: str) -> str:
    return next(n for n in NOMBRES if nom.startswith(n))


def ouvrir(dossier: Path, nom: str) -> tuple[np.ndarray, np.ndarray]:
    image = nib.load(dossier / f"{SUJET}_{nom}.nii.gz")
    return np.nan_to_num(image.get_fdata(dtype=np.float32)), image.affine


def suivre_tout(champ: f.Champ, departs: np.ndarray) -> np.ndarray:
    toutes = [x for i in range(0, len(departs), LOT) for x in f.suivre(champ, departs[i:i + LOT]) if f.longueur(x) > LONGUEUR_MIN_MM]
    return np.stack([f.en_points(x, POINTS_SUIVI) for x in toutes])


def tracer(champ: f.Champ, departs: np.ndarray, regions: k.Regions, hasard: np.random.Generator) -> dict[str, np.ndarray]:
    """Un premier passage partout, puis un second autour des fibres trouvées pour les faisceaux qui en ont peu."""
    toutes, faisceaux = suivre_tout(champ, departs), {}
    for nom, regle in k.REGLES.items():
        siennes = toutes[regle(regions, toutes)]
        if len(siennes) == 0:
            raise ValueError(f"aucune fibre pour {nom}")
        if len(siennes) < 10 * NOMBRES[famille(nom)]:
            autour = siennes.reshape(-1, 3)
            autour = autour[hasard.integers(len(autour), size=LOT)] + hasard.normal(0, 1.2, (LOT, 3))
            de_plus = suivre_tout(champ, autour)
            siennes = np.concatenate([siennes, de_plus[regle(regions, de_plus)]])
        choix = siennes[hasard.permutation(len(siennes))[:FIBRES_COMPAREES]].astype(np.float32)
        portee, part = VOISINAGE[famille(nom)]
        faisceaux[nom] = f.sans_isolees(choix, portee, round(part * len(choix)))
    return faisceaux


def vers_notre_cerveau(regions: k.Regions, cartes: np.ndarray, vers_mm: np.ndarray):
    """Rend la fonction qui amène un point de cette personne dans notre cerveau, et les contrôles du calage."""
    x = np.indices(regions.etiquettes.shape).reshape(3, -1).T @ regions.vers_mm[0, :3] + regions.vers_mm[0, 3]
    gauche = (x < regions.centre(k.CALLEUX)[0]).reshape(regions.etiquettes.shape)
    simples = c.en_synthseg(regions.etiquettes, gauche)
    eux = [np.isin(simples, g).astype(np.float32) for g in c.GROUPES]
    return c.superposer(eux, regions.vers_mm, c.par_groupes(cartes, ETIQUETTES), vers_mm)


def garder_dedans(fibre: np.ndarray, profondeur: np.ndarray) -> np.ndarray:
    """La plus longue partie de la fibre située sous la surface de notre cerveau."""
    dedans = np.concatenate([[False], profondeur > SOUS_LA_SURFACE_MM, [False]])
    bornes = np.flatnonzero(np.diff(dedans.astype(int)))
    if len(bornes) == 0:
        return fibre[:0]
    debut, fin = max(zip(bornes[::2], bornes[1::2]), key=lambda b: b[1] - b[0])
    return fibre[debut:fin]


def main():
    aomic, pieces, cartes, sortie = (Path(a) for a in sys.argv[1:5])
    hasard = np.random.default_rng(20261228)
    fa, vers_mm = ouvrir(aomic, "model-DTI_desc-WLS_FA")
    directions, _ = ouvrir(aomic, "model-DTI_desc-WLS_EVECS")
    masque = ouvrir(aomic, "desc-brain_mask")[0] > 0
    calage, avant, apres = c.caler_rigide(fa, masque, vers_mm, *ouvrir(aomic, "label-WM_probseg"))
    carte, carte_mm = ouvrir(aomic, "desc-aparcaseg_dseg")
    regions = k.Regions(np.rint(carte).astype(int), np.linalg.inv(carte_mm), carte_mm)
    image_mm = calage @ vers_mm
    champ = f.Champ(directions @ calage[:3, :3].T.astype(np.float32), np.where(ndi.binary_erosion(masque), fa, 0), np.linalg.inv(image_mm))
    points = np.argwhere((fa > FA_DEPART) & ndi.binary_erosion(masque, iterations=2))
    departs = c.appliquer(image_mm, np.concatenate([points + hasard.uniform(-0.5, 0.5, points.shape) for _ in range(2)]))
    faisceaux = tracer(champ, departs, regions, hasard)

    nos_pieces, nos_cartes = np.load(pieces), np.load(cartes)["cartes"].astype(np.float32) / 255
    fin = nos_pieces["affine"]
    un_mm = fin.copy()
    un_mm[:3, :3], un_mm[:3, 3] = fin[:3, :3] * 2, c.appliquer(fin, np.array([[0.5, 0.5, 0.5]]))[0]
    aller, controles = vers_notre_cerveau(regions, nos_cartes, un_mm)
    profondeur = ndi.distance_transform_edt(nos_cartes[0] < 0.5)

    livres, bilan = [], {}
    for nom, siennes in faisceaux.items():
        places = aller(siennes)
        fonds = ndi.map_coordinates(profondeur, c.appliquer(np.linalg.inv(un_mm), places.reshape(-1, 3)).T, order=1).reshape(places.shape[:2])
        coupees = [x for x in (garder_dedans(p, d) for p, d in zip(places, fonds)) if len(x) > 1 and f.longueur(x) > LONGUEUR_MIN_MM * 0.8]
        toutes = np.stack([f.en_points(f.adoucir(x, ADOUCI_MM), POINTS_LIVRES) for x in coupees])
        toutes = f.orienter(toutes, toutes[0])
        if famille(nom) == "voie-motrice":
            if toutes[:, 0, 2].mean() < toutes[:, -1, 2].mean():
                toutes = toutes[:, ::-1]  # les commandes des mouvements descendent : la fibre commence en haut
            toutes = f.pres_du_milieu(toutes, *TRONC)
        choix = f.etaler(toutes, NOMBRES[famille(nom)])
        x, y, z = np.moveaxis(choix - nos_pieces["centre"], -1, 0)
        scene = np.stack([x, z, -y], axis=-1)  # la scène a Y vers le haut et regarde vers -Z
        livres.append({"id": nom, "nombre": len(scene), "places": base64.b64encode(np.rint(scene / PAS_FICHIER_MM).astype("<i2").tobytes()).decode()})
        bilan[nom] = {"suivies": len(siennes), "retenues": len(toutes), "livrees": len(scene), "dedans": round(float((fonds > 0).mean()), 3),
                      "longueur_mm": round(float(np.mean([f.longueur(p) for p in choix]))), "x_moyen_mm": round(float(x.mean()), 1)}
    sortie.write_text(json.dumps({"points": POINTS_LIVRES, "pas_mm": PAS_FICHIER_MM, "faisceaux": livres}, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print("RAPPORT " + json.dumps({"calage": [round(avant, 2), round(apres, 2)], **controles, "faisceaux": bilan, "octets": sortie.stat().st_size}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

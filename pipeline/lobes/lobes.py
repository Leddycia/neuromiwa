"""Les lobes de notre cerveau : posés d'après une autre personne, puis corrigés sur notre sillon central.

Usage : python lobes.py <dossier AOMIC> <pieces.npz> <cartes.npz> <volume.json>
Écrit une étiquette par point de cortex, tous les 1 mm, dans le repère du modèle 3D. porter.mjs la pose ensuite sur les sommets.
"""
import base64
import json
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage as ndi

sys.path[1:1] = [str(Path(__file__).resolve().parents[1] / nom) for nom in ("faisceaux", "cerveau")]
import caler as c  # noqa: E402
import choisir as k  # noqa: E402
import faisceaux as fx  # noqa: E402
from lignes import DROITE, GAUCHE  # noqa: E402
from poser import en_lobes, voter  # noqa: E402
from reseau import ETIQUETTES  # noqa: E402
from tracer import tracer  # noqa: E402

NOMS = ("frontal", "parietal", "temporal", "occipital", "insula")
# Le cortex dans notre découpe, dans celle d'AOMIC, l'intérieur de l'hémisphère sous le cortex, et la ligne relevée de ce côté.
COTES = {
    "hemisphere-gauche": (3, 1, (2, 4, 5, 10, 11, 12, 13, 17, 18, 26, 28), GAUCHE),
    "hemisphere-droit": (42, 2, (41, 43, 44, 49, 50, 51, 52, 53, 54, 58, 60), DROITE),
}


def main():
    aomic, pieces, cartes, sortie = (Path(a) for a in sys.argv[1:5])
    carte, carte_mm = fx.ouvrir(aomic, "desc-aparcaseg_dseg")
    regions = k.Regions(np.rint(carte).astype(int), np.linalg.inv(carte_mm), carte_mm)
    nos_pieces, nos_cartes = np.load(pieces), np.load(cartes)["cartes"].astype(np.float32) / 255
    fin = nos_pieces["affine"]
    un_mm = fin.copy()
    un_mm[:3, :3], un_mm[:3, 3] = fin[:3, :3] * 2, c.appliquer(fin, np.array([[0.5, 0.5, 0.5]]))[0]
    aller, controles = fx.vers_notre_cerveau(regions, nos_cartes, un_mm)

    siens = np.argwhere((regions.etiquettes >= 1000) & (regions.etiquettes % 1000 > 0))
    ses_regions, places = regions.etiquettes[tuple(siens.T)], aller(c.appliquer(carte_mm, siens.astype(float)))
    decoupe = np.array(ETIQUETTES)[nos_cartes.argmax(axis=0)]
    livres, bilan = {}, {}
    for nom, (etiquette, base, interieur, lignes) in COTES.items():
        cortex, du_cote = decoupe == etiquette, ses_regions // 1000 == base
        points = np.argwhere(cortex)
        poses = np.zeros(cortex.shape, np.int16)
        poses[tuple(points.T)] = en_lobes(voter(places[du_cote], ses_regions[du_cote], c.appliquer(un_mm, points.astype(float))))
        blanche = ndi.gaussian_filter(sum(nos_cartes[ETIQUETTES.index(i)] for i in interieur), 0.6) > 0.5
        lobes = tracer(blanche, cortex, poses, lignes)
        livres[nom] = base64.b64encode(lobes.astype(np.uint8).tobytes()).decode()
        bilan[nom] = {n: round(float((lobes[cortex] == i).mean()), 3) for i, n in enumerate(NOMS, 1)}
    origine = un_mm[:3, 3] - nos_pieces["centre"]  # le modèle 3D est centré
    sortie.write_text(json.dumps({"forme": list(decoupe.shape), "origine_mm": [round(float(v), 4) for v in origine], "cotes": livres}) + "\n", encoding="utf-8", newline="\n")
    print("RAPPORT " + json.dumps({**controles, "part du cortex": bilan}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

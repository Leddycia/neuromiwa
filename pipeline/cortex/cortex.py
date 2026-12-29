"""Prépare la vue du cortex : cellules, couches et neurones de H01, dans un même repère.

Depuis la racine, après couches.mjs : .venv/Scripts/python.exe pipeline/cortex/cortex.py
Rend, dans assets-raw/h01-cortex/derive : cellules-leger.json, cellules-fin.json, neurones.npz (pour Blender), mesures.json.
"""
import base64
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import arbres  # noqa: E402
import lire  # noqa: E402

POUSSE_MIN = 6.0  # µm : plus court, c'est une épine ou une bavure du tracé
GRAINE = 20261228
PART_LEGERE = 3  # le téléphone montre une cellule sur trois
RAYON_PAS = 0.05  # µm
ENSEMBLE = 8  # neurones traités en même temps


def preparer(tache):
    morceaux, centres, tailles = tache
    arbre = arbres.enraciner(morceaux, centres, tailles)
    garde = arbres.elaguer(arbre, POUSSE_MIN)
    suites = arbres.branches(arbre, garde)
    traits = [np.column_stack([arbres.adoucir(arbre.points[s]), arbre.rayons[s], arbre.chemin[s]]) for s in suites]
    mesure = sum(float(np.linalg.norm(np.diff(arbre.points[s], axis=0), axis=1).sum()) for s in suites)
    return traits, arbre.centre, arbre.rayon, mesure


def ecrire_cellules(fichier, points, rayons, couches):
    """Places sur 16 bits, rayons et couches sur 8 bits, en texte pour un transport simple."""
    bas, haut = points.min(axis=0), points.max(axis=0)
    pas = (haut - bas) / 65535
    coder = lambda v, genre: base64.b64encode(np.round(v).astype(genre).tobytes()).decode()  # noqa: E731
    fichier.write_text(json.dumps({
        "nombre": len(points), "origine_mm": (bas / 1000).round(6).tolist(), "pas_mm": (pas / 1000).tolist(), "rayon_pas_mm": RAYON_PAS / 1000,
        "places": coder((points - bas) / pas, "<u2"), "rayons": coder((rayons / RAYON_PAS).clip(0, 255), "u1"), "couches": coder(couches, "u1"),
    }), encoding="utf-8")


def main():
    derive = lire.DOSSIER / "derive"
    carte = lire.carte_des_couches()
    centres, tailles = lire.corps_cellulaires()
    repere = lire.reperer(carte, 330 * 0.528)
    couche = lire.couche_de(carte, centres)
    dedans = couche > 0
    points, rayons, couche_dedans = repere.poser(centres)[dedans], tailles[dedans], couche[dedans]
    ordre = np.random.default_rng(GRAINE).permutation(len(points))
    for nom, choix in (("fin", ordre), ("leger", ordre[::PART_LEGERE])):
        choix = np.sort(choix)
        ecrire_cellules(derive / f"cellules-{nom}.json", points[choix], rayons[choix], couche_dedans[choix])

    neurones = lire.neurones()
    with ProcessPoolExecutor(ENSEMBLE) as equipe:
        prets = list(equipe.map(preparer, [(m, centres, tailles) for m in neurones.values()]))
    corps = np.array([p[1] for p in prets])
    traits = [np.column_stack([repere.poser(t[:, :3]), t[:, 3:]]) for p in prets for t in p[0]]
    couches_neurones = lire.couche_de(carte, corps)
    np.savez(derive / "neurones.npz", valeurs=np.vstack(traits).astype(np.float32), fins=np.cumsum([len(t) for t in traits]),
             neurone=np.repeat(np.arange(len(prets)), [len(p[0]) for p in prets]), corps=repere.poser(corps), rayons=np.array([p[2] for p in prets]), couches=couches_neurones)
    aires = np.bincount(carte.ravel(), minlength=8)[1:] * lire.PAS_CARTE ** 2 / 1e6
    contours = [repere.poser(np.column_stack([np.argwhere(carte == k)[:, ::-1] * lire.PAS_CARTE, np.zeros((carte == k).sum())])).mean(axis=0) / 1000 for k in range(1, 8)]
    mesures = {
        "cellules": int(dedans.sum()), "cellules_par_couche": np.bincount(couche_dedans, minlength=8)[1:].tolist(), "aires_mm2": aires.round(3).tolist(),
        "neurones": len(prets), "neurones_par_couche": np.bincount(couches_neurones, minlength=8)[1:].tolist(), "longueur_mm": round(sum(p[3] for p in prets) / 1000, 1),
        "chemin_max_mm": round(float(np.vstack(traits)[:, 4].max()) / 1000, 3), "taille_mm": (np.ptp(points, axis=0) / 1000).round(3).tolist(),
        "milieux_mm": np.array(contours).round(3).tolist(), "branches": len(traits),
    }
    (derive / "mesures.json").write_text(json.dumps(mesures, indent=1), encoding="utf-8")
    print(json.dumps(mesures))


if __name__ == "__main__":
    main()

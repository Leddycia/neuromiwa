"""Cherche dans H01 une synapse excitatrice bien lisible : un bouton rond face à la tête d'une épine reliée à sa dendrite.

Usage : python choisir.py <réserve> <premier rang> <nombre> <rapport.json>
"""
import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import requests
from scipy import ndimage

import h01

DEMI_NM = 1300  # demi-côté de la boîte examinée
FINESSE = 2  # 32 x 32 x 33 nm : assez pour trier
GRAINE = 20261226


def mesurer(volume, depart, arrivee):
    milieu = (depart + arrivee) / 2 * [8, 8, 33]
    bas = np.round((milieu - DEMI_NM) / volume.pas).astype(int)
    haut = np.round((milieu + DEMI_NM) / volume.pas).astype(int)
    boite = volume.lire(bas, haut)
    def nom(p):
        i = np.clip(np.round(p * [8, 8, 33] / volume.pas).astype(int) - bas, 0, np.array(boite.shape) - 1)
        return int(boite[tuple(i)])
    avant, apres = nom(depart), nom(arrivee)
    if not avant or not apres or avant == apres:
        return None
    axone, dendrite = boite == avant, boite == apres
    ecart = np.linalg.norm((np.stack(np.meshgrid(*(np.arange(s) for s in boite.shape), indexing="ij"), -1) + bas) * volume.pas - milieu, axis=-1)
    contact = ndimage.binary_dilation(axone, iterations=2) & dendrite & (ecart < 700)
    if contact.sum() < 20:
        return None
    ra, rd = (ndimage.distance_transform_edt(np.pad(m, 1), sampling=volume.pas)[1:-1, 1:-1, 1:-1] for m in (axone, dendrite))
    pres = ecart < 450
    # Le col : on élargit le seuil jusqu'à ce que la tête ne soit plus reliée au gros tronc.
    tete = np.unravel_index(np.argmax(np.where(pres, rd, 0)), rd.shape)
    tronc = np.unravel_index(np.argmax(rd), rd.shape)
    col = 0
    for seuil in range(16, int(rd[tete]) + 1, 8):
        morceaux, _ = ndimage.label(rd >= seuil)
        if morceaux[tete] == 0 or morceaux[tete] != morceaux[tronc]:
            break
        col = seuil
    bords = [int(axone[tuple(slice(None) if a != axe else cote for a in range(3))].any()) for axe in range(3) for cote in (0, -1)]
    return {
        "contact_nm2": round(float(contact.sum()) * float(np.prod(volume.pas)) ** (2 / 3) / 2), "bouton_rayon": round(float(ra[pres].max())), "tete_rayon": round(float(rd[tete])),
        "tronc_rayon": round(float(rd[tronc])), "tronc_loin": round(float(np.linalg.norm((np.array(tronc) - tete) * volume.pas))), "col_rayon": col, "axone_traverse": sum(bords),
        "avant": str(avant), "apres": str(apres),
    }


def note(m):
    """Une grosse tête, un col fin, un tronc visible, un bouton large, un axone qui entre et sort."""
    epine = 1.0 if m["tronc_loin"] > 500 and m["tronc_rayon"] > m["tete_rayon"] * 1.2 and m["col_rayon"] < m["tete_rayon"] * 0.6 else 0.0
    return round(epine * 3 + min(m["bouton_rayon"], 420) / 140 + min(m["tete_rayon"], 300) / 120 + min(m["contact_nm2"], 4e5) / 2e5 + min(m["axone_traverse"], 2) * 0.6, 2)


def main():
    dossier, premier, nombre, sortie = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    reserve = h01.Reserve(dossier)
    departs, arrivees, genres = h01.quelques_synapses(reserve)
    ordre = np.random.default_rng(GRAINE).permutation(np.flatnonzero(genres == 2))
    volume = h01.Volume(reserve, h01.CELLULES, FINESSE)
    debut = time.monotonic()
    abandons = []

    def examiner(rang):
        try:
            mesures = mesurer(volume, departs[rang], arrivees[rang])
        except (h01.Delai, requests.RequestException):
            abandons.append(int(rang))
            return None
        return mesures and {"rang": int(rang), "note": note(mesures), "depart": departs[rang].tolist(), "arrivee": arrivees[rang].tolist(), **mesures}

    with ThreadPoolExecutor(3) as equipe:
        fiches = [f for f in equipe.map(examiner, ordre[premier:premier + nombre]) if f]
    fiches.sort(key=lambda f: -f["note"])
    with open(sortie, "w", encoding="utf-8") as fichier:
        json.dump(fiches, fichier, indent=1)
    print(f"{len(fiches)} mesurées, {reserve.pris()} octets, {time.monotonic() - debut:.0f} s")
    for f in fiches[:6]:
        print({k: v for k, v in f.items() if k not in ("depart", "arrivee")})
    if abandons:
        sys.exit(f"{len(abandons)} synapses non examinées, faute de temps ou de réseau : relancer pour les reprendre")


if __name__ == "__main__":
    main()

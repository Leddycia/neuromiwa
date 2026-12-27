"""Garde la synapse retenue : le contour du bouton et celui de l'épine, en fine résolution, et une image du microscope pour contrôler.

Usage : python extraire.py <réserve> <sortie.npz> <controle.png>
La synapse vient du tirage de choisir.py. Relancer si le temps manque : ce qui est lu reste sur le disque.
"""
import sys

import numpy as np
from PIL import Image

import h01

RANG = 6637  # dans le tirage de 10 000 synapses : note 7,1, la meilleure des candidates examinées
AVANT, APRES = 6053414752, 6111686679  # le bouton, puis l'épine et sa dendrite
DEMI_NM = 1500
PAS_SYNAPSES = np.array([8, 8, 33])


def boite(volume, milieu, demi):
    return np.round((milieu - demi) / volume.pas).astype(int), np.round((milieu + demi) / volume.pas).astype(int)


def controle(reserve, milieu, cellules, masques, chemin):
    """La coupe du milieu : l'image du microscope, et la même avec les deux contours."""
    image = h01.Volume(reserve, h01.IMAGE, 1)  # 8 x 8 x 33 nm, comme les contours
    demi = np.array([DEMI_NM, DEMI_NM, 1])
    bas, haut = boite(image, milieu, demi)
    haut[2] = bas[2] + 1
    gris = image.lire(bas, haut)[:, :, 0].T.astype(float)
    couleurs = np.repeat(gris[..., None], 3, axis=2)
    for masque, teinte in zip(masques, ([90, 150, 255], [255, 130, 80])):
        dedans = masque[:, :, masque.shape[2] // 2].T[:gris.shape[0], :gris.shape[1]]
        couleurs[dedans] = couleurs[dedans] * 0.65 + np.array(teinte) * 0.35
    Image.fromarray(np.concatenate([np.repeat(gris[..., None], 3, axis=2), couleurs], 1).astype(np.uint8)).save(chemin)


def main():
    dossier, sortie, image = sys.argv[1:4]
    reserve = h01.Reserve(dossier)
    departs, arrivees, _ = h01.quelques_synapses(reserve)
    depart, arrivee = departs[RANG] * PAS_SYNAPSES, arrivees[RANG] * PAS_SYNAPSES
    milieu = (depart + arrivee) / 2
    cellules = h01.Volume(reserve, h01.CELLULES, 0)
    bas, haut = boite(cellules, milieu, DEMI_NM)
    noms = cellules.lire(bas, haut)
    masques = noms == AVANT, noms == APRES
    if not all(m.any() for m in masques):
        raise RuntimeError("Le bouton ou l'épine manque dans la région lue")
    # Les voisins aussi : ils disent combien le tissu est serré autour d'une vraie synapse.
    connus, rangs = np.unique(noms, return_inverse=True)
    np.savez_compressed(sortie, cellules=rangs.reshape(noms.shape).astype(np.uint16), avant=np.searchsorted(connus, AVANT), apres=np.searchsorted(connus, APRES), vide=np.searchsorted(connus, 0), pas=cellules.pas, origine=bas * cellules.pas - milieu, depart=depart - milieu, arrivee=arrivee - milieu)
    controle(reserve, milieu, cellules, masques, image)
    print({"forme": noms.shape, "pas_nm": cellules.pas.tolist(), "cellules": int(np.unique(noms).size), "avant_nm3": int(masques[0].sum() * np.prod(cellules.pas)), "apres_nm3": int(masques[1].sum() * np.prod(cellules.pas)), "octets": reserve.pris()})


if __name__ == "__main__":
    main()

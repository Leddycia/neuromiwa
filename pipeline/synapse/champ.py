"""Du découpage en tranches aux formes lisses : les champs de distance du bouton, de l'épine et des voisins, puis la place des petites pièces.

Usage : python champ.py <extrait.npz> <champ.npz> <lieux.json>
Repère rendu : micromètres, origine au milieu du contact, y vers le bouton, x le long du contact.
La forme vient de H01. Les vésicules, les récepteurs et la largeur de la fente sont dessinés.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

PAS = 12.0  # nm, finesse des champs
PAS_VOISINS = 24.0  # le fond, plus flou, se contente de moitié moins
LISSAGE = (14.0, 14.0, 26.0)  # nm : efface les marches entre les tranches de 33 nm
FENTE_NM = 16.0  # source S29 : 14 à 16,5 nm dans des synapses humaines
CONTACT_NM = 26.0  # plus près que cela des deux cellules, c'est le contact
BORD_NM = 60.0  # au bord du contact, l'effet s'éteint sur cette distance
RAYON_VESICULE = 20.0
ARRIMEES = 6
VESICULES, RECEPTEURS, POINTS_FENTE = 170, 44, 60
CHEMIN_MAX = 4000.0  # nm : 1 dans le fichier
VOISINS = 14
FILS = 4
GRAINE = 20261226


def distance_signee(masque, pas):
    """Négative dedans, positive dehors, en nanomètres."""
    return (ndimage.distance_transform_edt(~masque, sampling=pas) - ndimage.distance_transform_edt(masque, sampling=pas)).astype(np.float32)


def champ(masque, pas, finesse=PAS):
    d = ndimage.gaussian_filter(distance_signee(masque, pas), [s / p for s, p in zip(LISSAGE, pas)])
    forme = [int((n - 1) * p / finesse) + 1 for n, p in zip(masque.shape, pas)]
    axes = [np.arange(f) * finesse / p for f, p in zip(forme, pas)]
    return ndimage.map_coordinates(d, np.meshgrid(*axes, indexing="ij"), order=1).astype(np.float32)


def garder_le_morceau(masque, pres):
    """La partie reliée au contact, sans les autres passages de la même cellule."""
    morceaux, _ = ndimage.label(masque)
    noms = morceaux[pres & masque]
    return morceaux == np.bincount(noms[noms > 0]).argmax()


def regler_la_fente(a, b, zone, largeur=FENTE_NM):
    """Dans la zone de contact, les deux membranes s'arrêtent à une demi-largeur de la surface du milieu ; ailleurs, elles gardent au moins cet écart.

    Le découpage de H01 laisse entre les cellules une bande sans nom, plus large que la vraie fente.
    """
    reste = (a + b - largeur) / 2 * zone
    a, b = a - reste, b - reste
    milieu = (a - b) / 2
    return np.maximum(a, milieu + largeur / 2), np.maximum(b, largeur / 2 - milieu)


def repere(points, sens):
    """Trois axes : x le long du contact, y du côté du bouton, z en travers."""
    _, _, axes = np.linalg.svd(points - points.mean(0), full_matrices=False)
    y = axes[2] * np.sign(axes[2] @ sens)
    x = axes[0] - y * (axes[0] @ y)
    x /= np.linalg.norm(x)
    return np.stack([x, y, np.cross(x, y)])


def chemins(dedans, sources):
    """Distance parcourue à l'intérieur de la cellule depuis le contact, en nanomètres, sur une grille deux fois plus large."""
    dedans, sources = dedans[::2, ::2, ::2], sources[::2, ::2, ::2]
    rangs = np.full(dedans.shape, -1)
    rangs[dedans] = np.arange(dedans.sum())
    liens = []
    for saut in [(i, j, k) for i in (0, 1) for j in (-1, 0, 1) for k in (-1, 0, 1) if (i, j, k) > (0, 0, 0)]:
        voisin = np.roll(rangs, [-s for s in saut], (0, 1, 2))
        for axe, s in enumerate(saut):  # pas de retour par le bord opposé
            if s:
                voisin[tuple(slice(None) if a != axe else (-1 if s > 0 else 0) for a in range(3))] = -1
        bons = (rangs >= 0) & (voisin >= 0)
        liens.append((rangs[bons], voisin[bons], np.full(bons.sum(), np.linalg.norm(saut) * PAS * 2)))
    i, j, d = (np.concatenate(c) for c in zip(*liens))
    n = int(dedans.sum())
    rendu = np.full(dedans.shape, CHEMIN_MAX, np.float32)
    rendu[dedans] = np.minimum(dijkstra(coo_matrix((d, (i, j)), (n, n)).tocsr(), directed=False, indices=rangs[sources & dedans], min_only=True), CHEMIN_MAX)
    # Hors de la cellule, on recopie la valeur la plus proche : la peau tombe parfois juste à côté d'un point intérieur.
    proche = ndimage.distance_transform_edt(~dedans, return_distances=False, return_indices=True)
    return rendu[tuple(proche)]


def arrivee_de_l_axone(dedans, contact):
    """L'axone traverse la boîte : l'impulsion entre par le bout le plus éloigné du contact."""
    bouts = np.zeros(dedans.shape, bool)
    for axe in range(3):
        for bord in (slice(0, 4), slice(-4, None)):
            tranche = tuple(slice(None) if a != axe else bord for a in range(3))
            bouts[tranche] |= dedans[tranche]
    morceaux, nombre = ndimage.label(bouts)
    if nombre < 2:
        raise RuntimeError("L'axone ne traverse pas la boîte")
    gros = [i for i in range(1, nombre + 1) if (morceaux == i).sum() > 400]
    centres = np.array(ndimage.center_of_mass(bouts, morceaux, gros)) * PAS
    return morceaux == gros[int(np.linalg.norm(centres - contact, axis=1).argmax())], len(gros)


def espacer(points, nombre, premier):
    """Les points les plus éloignés les uns des autres, en partant du premier."""
    choisis, ecart = [premier], np.linalg.norm(points - points[premier], axis=1)
    while len(choisis) < nombre:
        choisis.append(int(ecart.argmax()))
        ecart = np.minimum(ecart, np.linalg.norm(points - points[choisis[-1]], axis=1))
    return choisis


def fermer_le_tissu(cellules, pas, milieu, sauf):
    """Les voisins les plus gros autour du contact : ils referment le tissu derrière la synapse."""
    cellules, pas = cellules[::3, ::3], pas * [3, 3, 1]
    autour = cellules[tuple(slice(int(max(0, (m - 1100) / p)), int((m + 1100) / p)) for m, p in zip(milieu, pas))]
    tailles = np.bincount(autour.ravel())
    tailles[[r for r in sauf if r < len(tailles)]] = 0
    with ThreadPoolExecutor(FILS) as equipe:
        champs = list(equipe.map(lambda nom: champ(cellules == nom, pas, PAS_VOISINS) + 14, np.argsort(-tailles)[:VOISINS]))  # un peu en retrait : ils ne se touchent pas
    return np.minimum.reduce(champs)


def lire(volume, points):
    return ndimage.map_coordinates(volume, (points / PAS).T, order=1, mode="nearest")


def normales(volume, points):
    n = np.stack([lire(volume, points + e) - lire(volume, points - e) for e in np.eye(3) * PAS], 1)
    return n / np.linalg.norm(n, axis=1, keepdims=True)


def poser_vesicules(a, contact, hasard):
    """Des boules qui ne se touchent pas, serrées près du contact. Les premières sont arrimées à la membrane."""
    centre = contact.mean(0)
    pres = contact[np.linalg.norm(contact - centre, axis=1) < 200]
    arrimees = pres[espacer(pres, ARRIMEES, int(np.linalg.norm(pres - centre, axis=1).argmin()))]
    vers = -normales(a, arrimees)
    for _ in range(12):  # jusqu'à toucher la membrane, sans la traverser
        arrimees = arrimees + vers * (lire(a, arrimees) + RAYON_VESICULE + 3)[:, None]
    lieux = np.argwhere(a < -(RAYON_VESICULE + 8)) * PAS
    loin = np.linalg.norm(lieux[:, None, :] - contact[::max(1, len(contact) // 200)][None], axis=2).min(1) if len(lieux) < 60_000 else None
    if loin is None:
        lieux = lieux[hasard.choice(len(lieux), 60_000, replace=False)]
        loin = np.concatenate([np.linalg.norm(m[:, None, :] - contact[::max(1, len(contact) // 200)][None], axis=2).min(1) for m in np.array_split(lieux, 20)])
    poids = np.exp(-loin / 170) + 0.02
    ordre = hasard.choice(len(lieux), len(lieux), replace=False, p=poids / poids.sum())
    poses = list(arrimees)
    for lieu in lieux[ordre] + hasard.uniform(-PAS / 2, PAS / 2, (len(lieux), 3)):
        if np.linalg.norm(np.array(poses) - lieu, axis=1).min() > RAYON_VESICULE * 2.12:
            poses.append(lieu)
        if len(poses) == VESICULES:
            break
    return np.array(poses)


def surface(contact, axes):
    """L'aire du contact, vue de face, en µm²."""
    vus = np.unique(np.round(contact @ axes[[0, 2]].T / PAS).astype(int), axis=0)
    return len(vus) * PAS ** 2 / 1e6


def main():
    source, sortie, lieux = sys.argv[1:4]
    f = np.load(source)
    cellules, pas = f["cellules"], f["pas"]
    milieu = -f["origine"]  # nm depuis le coin de la boîte
    grille = np.stack(np.meshgrid(*(np.arange(n) * p for n, p in zip(cellules.shape, pas)), indexing="ij"), -1)
    pres = np.linalg.norm(grille - milieu, axis=-1) < 400
    del grille
    masques = [garder_le_morceau(cellules == int(f[nom]), pres) for nom in ("avant", "apres")]
    with ThreadPoolExecutor(FILS) as equipe:
        a, b = equipe.map(lambda m: champ(m, pas), masques)
        voisins = equipe.submit(fermer_le_tissu, cellules, pas, milieu, [int(f[n]) for n in ("avant", "apres", "vide")]).result()
    contact = np.argwhere((np.abs(a) < CONTACT_NM) & (np.abs(b) < CONTACT_NM) & (np.abs(a - b) < PAS)) * PAS
    contact = contact[np.linalg.norm(contact - milieu, axis=1) < 600]
    ecart = float(np.median(lire(a, contact) + lire(b, contact)))
    au_contact = np.zeros(a.shape, bool)
    au_contact[tuple((contact / PAS).round().astype(int).T)] = True
    au_contact = ndimage.binary_dilation(au_contact, iterations=4)
    zone = np.clip(1 - ndimage.distance_transform_edt(~au_contact, sampling=PAS) / BORD_NM, 0, 1).astype(np.float32)
    a, b = regler_la_fente(a, b, ndimage.gaussian_filter(zone, 1.5))
    largeur = float(np.median(lire(a, contact) + lire(b, contact)))
    origine = contact.mean(0)
    axes = repere(contact, (np.argwhere(a < -60) * PAS).mean(0) - origine)
    vers_scene = lambda p: (np.asarray(p) - origine) @ axes.T / 1000

    hasard = np.random.default_rng(GRAINE)
    vesicules = poser_vesicules(a, contact, hasard)
    sur_epine = contact.copy()
    for _ in range(8):
        sur_epine = sur_epine - normales(b, sur_epine) * lire(b, sur_epine)[:, None]
    sur_epine = sur_epine[np.linalg.norm(sur_epine - origine, axis=1) < 250]
    recepteurs = sur_epine[espacer(sur_epine, RECEPTEURS, 0)]
    ronds = lambda t: np.round(t, 4).tolist()
    bout, bouts = arrivee_de_l_axone(a < 6, origine)
    with ThreadPoolExecutor(2) as equipe:
        chemin_bouton, chemin_epine = equipe.map(lambda c: chemins(*c), ((a < 6, bout), (b < 6, au_contact)))
    with open(lieux, "w", encoding="utf-8", newline="\n") as fichier:
        json.dump({
            "arrimees": ARRIMEES, "rayon": RAYON_VESICULE / 1000, "largeur": FENTE_NM / 1000,
            "vesicules": ronds(vers_scene(vesicules)), "ouvertures": ronds(normales(a, vesicules[:ARRIMEES]) @ axes.T),
            "arrivee": round(float(np.median(lire(chemin_bouton, contact / 2))) / 1000, 3), "bout": ronds(vers_scene(np.argwhere(bout).mean(0) * PAS)),
            "fente": ronds(vers_scene(contact[espacer(contact, POINTS_FENTE, 0)])), "recepteurs": ronds(vers_scene(recepteurs)), "debout": ronds(normales(b, recepteurs) @ axes.T),
        }, fichier)
        fichier.write("\n")

    np.savez(
        sortie, bouton=a, epine=b, voisins=voisins, zone=zone, origine=origine, axes=axes, pas=PAS, pas_voisins=PAS_VOISINS, chemin_bouton=chemin_bouton, chemin_epine=chemin_epine,
    )
    print(json.dumps({
        "contact_um2": round(surface(contact, axes), 3), "ecart_entre_contours_nm": round(ecart, 1), "fente_nm": round(largeur, 1), "vesicules": len(vesicules), "recepteurs": len(recepteurs),
        "bouton_um": ronds(np.ptp(vers_scene(np.argwhere(a < 0) * PAS), axis=0)), "epine_um": ronds(np.ptp(vers_scene(np.argwhere(b < 0) * PAS), axis=0)), "voisins": VOISINS, "bouts_de_l_axone": bouts,
    }))


if __name__ == "__main__":
    main()

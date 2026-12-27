"""Lit de petits morceaux de H01, le fragment de cortex humain publié par Google et Harvard (CC BY 4.0).

Les volumes pèsent des téraoctets : on ne demande que les octets utiles, on les garde sur le disque, et on s'arrête à PLAFOND.
Format : « neuroglancer precomputed », découpé en fragments (sharded).
"""
import gzip
import hashlib
import io
import json
import time
from concurrent.futures import ThreadPoolExecutor
from itertools import product
from pathlib import Path
from threading import Lock

import numpy as np
import requests

SERVEUR = "https://h01-release.storage.googleapis.com/data/"
CELLULES, IMAGE, SYNAPSES = "20210601/c3", "20210601/4nm_raw", "20210729/c3/synapses/precomputed"
PLAFOND = 60_000_000  # octets : l'accord donné pour le lot 8
GENRES = {1: "inhibitrice", 2: "excitatrice"}
ENSEMBLE = 12  # blocs demandés en même temps
ESSAIS = 4


class Delai(RuntimeError):
    """Le temps accordé est écoulé : relancer reprend avec ce qui est déjà sur le disque."""


class Reserve:
    """Le disque d'abord, le réseau ensuite, jamais au-delà du plafond. Un seul processus à la fois ; plusieurs fils sont permis."""

    def __init__(self, dossier, plafond=PLAFOND, duree=50):
        self.dossier, self.plafond, self.limite = Path(dossier), plafond, time.monotonic() + duree
        self.dossier.mkdir(parents=True, exist_ok=True)
        self.garde, self.verrous = Lock(), {}
        self.total = sum(f.stat().st_size for f in self.dossier.glob("*.bin"))
        self.connexion = requests.Session()  # la même connexion resert : bien plus rapide
        self.connexion.mount("https://", requests.adapters.HTTPAdapter(pool_connections=1, pool_maxsize=32))

    def pris(self):
        return self.total

    def lire(self, chemin, debut=None, fin=None):
        cle = hashlib.sha256(f"{chemin} {debut} {fin}".encode()).hexdigest()[:24]
        fichier = self.dossier / f"{cle}.bin"
        with self.garde:
            verrou = self.verrous.setdefault(cle, Lock())
        with verrou:
            if fichier.exists():
                return fichier.read_bytes()
            with self.garde:
                prevu = (fin - debut) if fin else 0
                if self.total + prevu > self.plafond:
                    raise RuntimeError(f"Plafond de {self.plafond} octets atteint")
                self.total += prevu  # compté avant de partir : les demandes simultanées ne dépassent pas ensemble
            octets = self.demander(chemin, {} if fin is None else {"Range": f"bytes={debut}-{fin - 1}", "Accept-Encoding": "identity"})
            if fin is None:
                with self.garde:
                    self.total += len(octets)
            elif len(octets) != fin - debut:
                raise RuntimeError(f"Morceau incomplet : {chemin}")
            attente = fichier.with_suffix(".attente")
            attente.write_bytes(octets)
            attente.replace(fichier)  # un arrêt en plein travail ne laisse pas un fichier à moitié écrit
            return octets

    def demander(self, chemin, entetes):
        for essai in range(ESSAIS):
            if time.monotonic() > self.limite:
                raise Delai("Temps écoulé")
            try:
                reponse = self.connexion.get(SERVEUR + chemin, headers=entetes, timeout=6)
                reponse.raise_for_status()
                return reponse.content
            except requests.RequestException:
                if essai == ESSAIS - 1:
                    raise
                time.sleep(0.3)
        raise AssertionError("jamais atteint")


def morton(place, grille):
    """Numéro d'un bloc : les bits de x, y et z entrelacés, sans ceux qui ne servent pas."""
    code, rang = 0, 0
    for bit in range(max(int(g - 1).bit_length() for g in grille)):
        for axe in range(3):
            if (1 << bit) < grille[axe]:
                code |= ((int(place[axe]) >> bit) & 1) << rang
                rang += 1
    return code


def deplier(octets, forme, bloc):
    """« compressed_segmentation » : chaque petit bloc a sa table de cellules. Rend un tableau x, y, z."""
    mots = np.frombuffer(octets, "<u4")
    mots = mots[mots[0]:]
    nombre = [-(-f // b) for f, b in zip(forme, bloc)]
    rendu = np.zeros(forme, np.uint64)
    taille = bloc[0] * bloc[1] * bloc[2]
    rangs = np.arange(taille)
    for k in range(nombre[2]):
        for j in range(nombre[1]):
            for i in range(nombre[0]):
                n = 2 * (i + nombre[0] * (j + nombre[1] * k))
                table, bits, valeurs = int(mots[n] & 0xFFFFFF), int(mots[n] >> 24), int(mots[n + 1])
                if bits:
                    position = rangs * bits
                    indices = (mots[valeurs + position // 32] >> (position % 32).astype(np.uint32)) & np.uint32((1 << bits) - 1 if bits < 32 else 0xFFFFFFFF)
                else:
                    indices = np.zeros(taille, np.int64)
                indices = indices.astype(np.int64)
                noms = mots[table + 2 * indices].astype(np.uint64) | (mots[table + 2 * indices + 1].astype(np.uint64) << np.uint64(32))
                cube = noms.reshape(bloc[2], bloc[1], bloc[0]).transpose(2, 1, 0)
                a, b, c = i * bloc[0], j * bloc[1], k * bloc[2]
                cible = rendu[a:a + bloc[0], b:b + bloc[1], c:c + bloc[2]]
                cible[...] = cube[:cible.shape[0], :cible.shape[1], :cible.shape[2]]
    return rendu


class Volume:
    def __init__(self, reserve, chemin, finesse):
        self.reserve, self.chemin = reserve, chemin
        self.echelle = json.loads(reserve.lire(f"{chemin}/info"))["scales"][finesse]
        self.pas = np.array(self.echelle["resolution"], float)  # nanomètres par point
        self.taille, self.bloc = self.echelle["size"], self.echelle["chunk_sizes"][0]
        self.grille = [-(-t // b) for t, b in zip(self.taille, self.bloc)]

    def octets_du_bloc(self, place):
        regles = self.echelle["sharding"]
        numero = morton(place, self.grille)
        hache = numero >> regles["preshift_bits"]
        petit = hache & ((1 << regles["minishard_bits"]) - 1)
        grand = (hache >> regles["minishard_bits"]) & ((1 << regles["shard_bits"]) - 1)
        fichier = f"{self.chemin}/{self.echelle['key']}/{grand:0{-(-regles['shard_bits'] // 4)}x}.shard"
        base = 16 << regles["minishard_bits"]
        debut, fin = np.frombuffer(self.reserve.lire(fichier, petit * 16, petit * 16 + 16), "<u8").astype(int)
        if debut == fin:
            return None
        table = self.reserve.lire(fichier, int(base + debut), int(base + fin))
        if regles["minishard_index_encoding"] == "gzip":
            table = gzip.decompress(table)
        numeros, sauts, tailles = np.frombuffer(table, "<u8").reshape(3, -1).astype(np.int64)
        rang = np.flatnonzero(np.cumsum(numeros) == numero)
        if not rang.size:
            return None
        depart = int(base + np.cumsum(sauts)[rang[0]] + np.cumsum(tailles)[rang[0]] - tailles[rang[0]])
        octets = self.reserve.lire(fichier, depart, depart + int(tailles[rang[0]]))
        return gzip.decompress(octets) if regles.get("data_encoding") == "gzip" else octets

    def lire_bloc(self, place):
        octets = self.octets_du_bloc(place)
        forme = tuple(min(b, t - p * b) for b, t, p in zip(self.bloc, self.taille, place))
        if self.echelle["encoding"] == "jpeg":
            if octets is None:
                return np.zeros(forme, np.uint8)
            from PIL import Image
            pixels = np.asarray(Image.open(io.BytesIO(octets)).convert("L"))
            return pixels.reshape(forme[2], forme[1], forme[0]).transpose(2, 1, 0)
        return np.zeros(forme, np.uint64) if octets is None else deplier(octets, forme, self.echelle["compressed_segmentation_block_size"])

    def lire(self, bas, haut):
        """Le parallélépipède [bas, haut[, en points de cette finesse."""
        bas, haut = np.array(bas, int), np.array(haut, int)
        places = list(product(*(range(d // b, (f - 1) // b + 1) for d, f, b in zip(bas, haut, self.bloc))))
        with ThreadPoolExecutor(ENSEMBLE) as equipe:
            morceaux = list(equipe.map(self.lire_bloc, places))
        rendu = np.zeros(haut - bas, morceaux[0].dtype)
        for place, morceau in zip(places, morceaux):
            origine = np.array(place) * self.bloc
            a, b = np.maximum(bas, origine), np.minimum(haut, origine + morceau.shape)
            rendu[tuple(slice(*s) for s in zip(a - bas, b - bas))] = morceau[tuple(slice(*s) for s in zip(a - origine, b - origine))]
        return rendu


def quelques_synapses(reserve):
    """Un tirage de 10 000 synapses au plus, réparties dans tout le fragment : départ, arrivée (points de 8 x 8 x 33 nm), genre."""
    octets = reserve.lire(f"{SYNAPSES}/spatial0/0_0_0")
    nombre = int(np.frombuffer(octets[:8], "<u8")[0])
    fiches = np.frombuffer(octets[8:8 + nombre * 28], np.dtype([("bouts", "<f4", 6), ("genre", "<u4")]))
    return fiches["bouts"][:, :3], fiches["bouts"][:, 3:], fiches["genre"]

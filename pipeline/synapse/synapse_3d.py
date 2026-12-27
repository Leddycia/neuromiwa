"""Fabrique la synapse du site avec Blender : le bouton, l'épine et les voisins d'après H01, la vésicule et le récepteur dessinés.

Usage : blender -b --factory-startup --python-exit-code 3 --python synapse_3d.py -- <champ.npz> <dossier> <leger|fin>
Rend le fichier brut du niveau demandé, en micromètres. Avec chaque sommet voyagent le chemin (texture, x), depuis le bout de
l'axone pour le bouton et depuis le contact pour l'épine, et la zone de contact (texture, y) : le site s'en sert pour faire avancer le signal.
"""
import json
import sys
from pathlib import Path

import bpy
import numpy as np
import openvdb
from mathutils import Vector, noise

CHEMIN_MAX = 4000.0  # nm : 1 dans le fichier
NIVEAUX = {
    "leger": {"bouton": 17_000, "epine": 23_000, "voisins": 17_000, "vesicule": 320, "recepteur": 260},
    "fin": {"bouton": 56_000, "epine": 74_000, "voisins": 46_000, "vesicule": 640, "recepteur": 700},
}


def mailler(champ, pas):
    grille = openvdb.FloatGrid(100.0)
    grille.copyFromArray(np.pad(champ, 1, constant_values=100.0).astype(np.float32))  # un bord vide referme les formes coupées par la boîte
    points, quads = grille.convertToQuads(isovalue=0)
    return (np.asarray(points, float) - 1) * pas, np.asarray(quads, np.int64)


def lire(volume, places):
    """Valeur entre les points de la grille, par moyenne des huit voisins."""
    places = np.clip(places, 0, np.array(volume.shape) - 1.001)
    bas = places.astype(int)
    reste = places - bas
    total = np.zeros(len(places))
    for coin in np.ndindex(2, 2, 2):
        poids = np.prod(np.where(coin, reste, 1 - reste), axis=1)
        total += poids * volume[tuple((bas + coin).T)]
    return total


def vers_blender(points):
    return np.column_stack([points[:, 0], -points[:, 2], points[:, 1]])  # Z en haut dans Blender


def poser(nom, points, faces):
    maillage = bpy.data.meshes.new(nom)
    maillage.from_pydata(vers_blender(points).tolist(), [], faces.tolist())
    maillage.validate()
    maillage.polygons.foreach_set("use_smooth", np.ones(len(maillage.polygons), bool))
    objet = bpy.data.objects.new(nom, maillage)
    bpy.context.scene.collection.objects.link(objet)
    return objet


def modifier(objet, genre, **reglages):
    outil = objet.modifiers.new(genre, genre)
    for cle, valeur in reglages.items():
        setattr(outil, cle, valeur)
    bpy.context.view_layer.objects.active = objet
    bpy.ops.object.modifier_apply(modifier=genre)


def alleger(objet, triangles):
    nombre = sum(len(p.vertices) - 2 for p in objet.data.polygons)
    if nombre > triangles:
        modifier(objet, "DECIMATE", ratio=triangles / nombre)


def lire_points(objet, attribut="co", source="vertices"):
    valeurs = np.empty(len(getattr(objet.data, source)) * 3, np.float32)
    getattr(objet.data, source).foreach_get(attribut, valeurs)
    x, y, z = valeurs.reshape(-1, 3).T.astype(float)
    return np.column_stack([x, z, -y])


def regler(objet, u, v, relief):
    """Texture : chemin et zone de contact. Couleur : teinte, creux et bosses."""
    maillage = objet.data
    indices = np.empty(len(maillage.loops), np.int32)
    maillage.loops.foreach_get("vertex_index", indices)
    maillage.uv_layers.new(name="UVMap").data.foreach_set("uv", np.column_stack([u, 1 - v])[indices].astype(np.float32).ravel())  # l'export retourne v
    teinte = np.array([0.5 + 0.5 * noise.noise(Vector(p / 0.16)) for p in lire_points(objet)])
    couleur = maillage.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    couleur.data.foreach_set("color", np.column_stack([teinte, relief, teinte * 0, teinte * 0 + 1]).astype(np.float32).ravel())
    maillage.color_attributes.active_color = couleur
    maillage.color_attributes.render_color_index = 0


def membrane(nom, donnees, triangles):
    """Une cellule de H01 : lissée, allégée, avec le grain d'une vraie membrane, sauf au contact où la fente doit rester régulière."""
    pas, axes, origine = float(donnees["pas"]), donnees["axes"], donnees["origine"]
    points, quads = mailler(donnees[nom], pas)
    objet = poser(nom, (points - origine) @ axes.T / 1000, quads[:, ::-1] if np.linalg.det(axes) < 0 else quads)
    alleger(objet, triangles)
    scene = lire_points(objet)
    dans_grille = lambda p: (p * 1000 @ axes + origine) / pas
    zone = np.clip(lire(donnees["zone"], dans_grille(scene)), 0, 1)
    normales = lire_points(objet, "normal")
    bosses = np.array([noise.fractal(Vector(p / 0.075), 1.0, 2.0, 3) for p in scene])
    scene += normales * (bosses * 0.006 * (1 - zone))[:, None]
    objet.data.vertices.foreach_set("co", vers_blender(scene).astype(np.float32).ravel())
    objet.data.update()
    chemin = lire(donnees[f"chemin_{nom}"], dans_grille(scene) / 2) / CHEMIN_MAX
    regler(objet, np.clip(chemin, 0, 1), zone, np.clip(0.5 + bosses * 0.5, 0, 1))
    return objet


def voisins(donnees, triangles):
    points, quads = mailler(donnees["voisins"], float(donnees["pas_voisins"]))
    axes = donnees["axes"]
    objet = poser("voisins", (points - donnees["origine"]) @ axes.T / 1000, quads[:, ::-1] if np.linalg.det(axes) < 0 else quads)
    modifier(objet, "SMOOTH", factor=0.5, iterations=6)
    alleger(objet, triangles)
    n = len(objet.data.vertices)
    regler(objet, np.ones(n), np.zeros(n), np.full(n, 0.5))
    return objet


def fondre(distances, rayon):
    """Réunion douce de plusieurs formes."""
    return -rayon * np.log(np.sum([np.exp(-d / rayon) for d in distances], axis=0))


def bille(p, centre, rayons):
    q = (p - centre) / rayons
    return (np.linalg.norm(q, axis=-1) - 1) * np.min(rayons)


def dessiner(nom, demi, distance, triangles, etirer=1.0):
    """Une forme donnée par sa distance, dans une boîte de demi-côté « demi », en nanomètres."""
    pas = demi / 32
    axe = np.arange(-demi, demi + pas / 2, pas)
    points, quads = mailler(distance(np.stack(np.meshgrid(axe, axe * etirer, axe, indexing="ij"), -1)), 1.0)
    objet = poser(nom, (points * [pas, pas * etirer, pas] - [demi, demi * etirer, demi]) / 1000, quads)
    alleger(objet, triangles)
    n = len(objet.data.vertices)
    regler(objet, np.zeros(n), np.zeros(n), np.full(n, 0.5))
    return objet


def vesicule(p):
    """Une boule de membrane de 40 nm, à peine bosselée par ses protéines."""
    d = np.linalg.norm(p, axis=-1) - 19.4
    n = 46
    for i in range(n):  # des points répartis sur la sphère
        y = 1 - 2 * (i + 0.5) / n
        tour = i * 2.39996
        large = np.sqrt(1 - y * y)
        d = fondre([d, np.linalg.norm(p - np.array([np.cos(tour) * large, y, np.sin(tour) * large]) * 17.6, axis=-1) - 2.2], 0.6)
    return d


def recepteur(p):
    """Quatre sous-unités autour d'un passage : un pied dans la membrane, une tête dans la fente."""
    morceaux = []
    for i in range(4):
        c, s = np.cos(i * np.pi / 2 + np.pi / 4), np.sin(i * np.pi / 2 + np.pi / 4)
        morceaux += [bille(p, np.array([c * 2.7, -2.5, s * 2.7]), np.array([2.1, 5.0, 2.1])), bille(p, np.array([c * 3.5, 4.4, s * 3.5]), np.array([3.0, 3.9, 3.0]))]
    d = fondre(morceaux, 0.7)
    return np.maximum(d, 1.35 - np.linalg.norm(p[..., [0, 2]], axis=-1))  # le passage


def main():
    source, dossier, nom = sys.argv[sys.argv.index("--") + 1:][:3]
    donnees, dossier, niveau = np.load(source), Path(dossier), NIVEAUX[nom]
    dossier.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    membrane("bouton", donnees, niveau["bouton"])
    membrane("epine", donnees, niveau["epine"])
    voisins(donnees, niveau["voisins"])
    dessiner("vesicule", 24.0, vesicule, niveau["vesicule"])
    dessiner("recepteur", 10.0, recepteur, niveau["recepteur"])
    for objet in bpy.data.objects:
        objet.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(dossier / f"synapse-{nom}-brut.glb"), export_format="GLB", export_apply=True, export_yup=True, export_normals=True, export_texcoords=True,
        export_materials="NONE", export_animations=False, export_vertex_color="ACTIVE",
    )
    print("RAPPORT " + json.dumps({o.name: sum(len(f.vertices) - 2 for f in o.data.polygons) for o in bpy.data.objects}))


if __name__ == "__main__":
    main()

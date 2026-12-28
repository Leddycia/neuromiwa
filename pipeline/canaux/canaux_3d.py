"""Fabrique les canaux du site avec Blender : la surface de trois vraies protéines, d'après leurs atomes (canaux.py), et un lipide dessiné.

Usage : blender -b --factory-startup --python-exit-code 3 --python canaux_3d.py -- <formes.npz> <dossier> <leger|fin>
Une unité vaut 10 nm. Chaque sommet porte la nuance de sa sous-unité (couleur, rouge), son creux (couleur, vert)
et la part qu'il prend à l'ouverture de la porte (texture, x).
"""
import json
import sys
from pathlib import Path

import bpy
import numpy as np
import openvdb
from mathutils import Matrix
from mathutils.kdtree import KDTree

UNITE = 100.0  # Å
NIVEAUX = {
    "leger": {"sodium": 22_000, "potassium": 18_000, "nmda": 30_000, "lipide": 44},
    "fin": {"sodium": 80_000, "potassium": 64_000, "nmda": 110_000, "lipide": 150},
}
PORTES = {"sodium": (-26.0, -4.0), "potassium": (-26.0, -4.0), "nmda": (6.0, 30.0)}  # Å : la hauteur de la porte ; celle du récepteur NMDA est du côté du dehors
LARGE = 17.0  # Å : au-delà, la porte n'entraîne plus rien


def lire(volume, coin, points, pas):
    p = np.clip((points - coin) / pas, 0, np.array(volume.shape) - 1.001)
    bas = p.astype(int)
    reste, total = p - bas, np.zeros(len(p))
    for c in np.ndindex(2, 2, 2):
        total += np.prod(np.where(c, reste, 1 - reste), axis=1) * volume[tuple((bas + c).T)]
    return total


def vers_blender(p):
    return np.column_stack([p[:, 0], -p[:, 2], p[:, 1]])


def poser(nom, points, quads):
    maillage = bpy.data.meshes.new(nom)
    maillage.from_pydata(vers_blender(points).tolist(), [], quads.tolist())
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


def sommets(objet):
    v = np.empty(len(objet.data.vertices) * 3, np.float32)
    objet.data.vertices.foreach_get("co", v)
    x, y, z = v.reshape(-1, 3).T.astype(float)
    return np.column_stack([x, z, -y])


def peindre(objet, u, nuance, creux):
    maillage = objet.data
    indices = np.empty(len(maillage.loops), np.int32)
    maillage.loops.foreach_get("vertex_index", indices)
    maillage.uv_layers.new(name="UVMap").data.foreach_set("uv", np.column_stack([u, np.ones(len(u))])[indices].astype(np.float32).ravel())
    couleur = maillage.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    couleur.data.foreach_set("color", np.column_stack([nuance, creux, nuance * 0, nuance * 0 + 1]).astype(np.float32).ravel())
    maillage.color_attributes.active_color = couleur
    maillage.color_attributes.render_color_index = 0


def mailler(champ, coin, pas):
    vdb = openvdb.FloatGrid(0.0)
    vdb.copyFromArray(champ.astype(np.float32))
    points, quads = vdb.convertToQuads(isovalue=float(np.log(2.0)))
    return np.asarray(points, float) * pas + coin, np.asarray(quads, np.int64)[:, ::-1]


def nuances_proches(points, places, nuances):
    """La nuance de l'atome le plus proche."""
    arbre = KDTree(len(places))
    for i, p in enumerate(places.tolist()):
        arbre.insert(p, i)
    arbre.balance()
    return nuances[[arbre.find(p)[1] for p in points.tolist()]]


def proteine(nom, donnees, triangles):
    objet = poser(nom, *mailler(donnees[f"{nom}_forme"], donnees[f"{nom}_coin"], float(donnees["pas"])))
    modifier(objet, "SMOOTH", factor=0.4, iterations=2)
    alleger(objet, triangles)
    p = sommets(objet)
    # Creux : un point entouré de beaucoup d'atomes reçoit peu de lumière.
    entoure = lire(donnees[f"{nom}_creux"], donnees[f"{nom}_coin_creux"], p, float(donnees["pas_creux"]))
    bas, haut = np.percentile(entoure, [3, 97])
    creux = 1 - np.clip((entoure - bas) / (haut - bas), 0, 1)
    rayon = np.hypot(p[:, 0], p[:, 2])
    bas_porte, haut_porte = PORTES[nom]
    milieu, demi = (bas_porte + haut_porte) / 2, (haut_porte - bas_porte) / 2
    porte = np.clip(1 - ((p[:, 1] - milieu) / demi) ** 2, 0, 1) * np.clip(1 - rayon / LARGE, 0, 1)
    peindre(objet, porte, nuances_proches(p, donnees[f"{nom}_places"], donnees[f"{nom}_teintes"]), creux)
    objet.data.transform(Matrix.Scale(1 / UNITE, 4))
    return objet


def lipide(donnees, triangles):
    objet = poser("lipide", *mailler(donnees["lipide_forme"], donnees["lipide_coin"], float(donnees["pas"])))
    alleger(objet, triangles)
    p = sommets(objet)
    peindre(objet, np.zeros(len(p)), np.clip((p[:, 1] + 3.2) / 2.2, 0, 1), np.clip(1 + p[:, 1] / 22, 0, 1))  # rouge : la tête
    objet.data.transform(Matrix.Scale(1 / UNITE, 4))
    return objet


def main():
    source, dossier, nom = sys.argv[sys.argv.index("--") + 1:][:3]
    donnees, dossier, niveau = np.load(source), Path(dossier), NIVEAUX[nom]
    dossier.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for piece in ("sodium", "potassium", "nmda"):
        proteine(piece, donnees, niveau[piece])
    lipide(donnees, niveau["lipide"])
    for objet in bpy.data.objects:
        objet.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(dossier / f"canaux-{nom}-brut.glb"), export_format="GLB", export_apply=True, export_yup=True, export_normals=True, export_texcoords=True,
        export_materials="NONE", export_animations=False, export_vertex_color="ACTIVE",
    )
    print("RAPPORT " + json.dumps({o.name: [sum(len(f.vertices) - 2 for f in o.data.polygons), [round(float(c), 3) for c in o.dimensions]] for o in bpy.data.objects}))


if __name__ == "__main__":
    main()

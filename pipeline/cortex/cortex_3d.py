"""Modèle les 104 neurones du cortex avec Blender : des corps cellulaires d'un seul tenant et leurs branches.

Usage : blender -b --factory-startup --python-exit-code 3 --python cortex_3d.py -- <neurones.npz> <dossier> <leger|fin>
Rend le fichier brut du niveau demandé, en millimètres. Chaque sommet porte sa distance au corps cellulaire, son neurone,
sa couche et son rayon : le site s'en sert pour faire avancer le signal et pour éclairer une couche.
"""
import json
import sys
from pathlib import Path

import bpy
import numpy as np
import openvdb
from mathutils import Vector, noise

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "neurone"))
import formes  # noqa: E402
import swc  # noqa: E402

PAS = 0.7  # µm, finesse du champ des corps cellulaires
RAYON_MIN = 0.12
RAYON_MAX = 5.0  # 1 dans le fichier
CHEMIN_MAX = 2000.0  # µm : 1 dans le fichier
NEURONES_MAX, COUCHES_MAX = 128, 8
CONE = 15.0  # µm : le corps cellulaire s'étire vers chaque grosse branche
RACINES = 7  # branches fondues dans le corps, au plus
NIVEAUX = {
    "leger": {"finesse": 5.0, "cotes": 3, "minimum": 16.0, "corps": 110},
    "fin": {"finesse": 1.6, "cotes": 4, "minimum": 6.0, "corps": 420},
}


def lire_traits(donnees):
    debuts = np.concatenate([[0], donnees["fins"][:-1]])
    return [(donnees["valeurs"][a:b].astype(float), int(n)) for a, b, n in zip(debuts, donnees["fins"], donnees["neurone"])]


def branches(traits, corps, rayons, niveau):
    tuyaux = []
    for valeurs, neurone in traits:
        points, larges, chemin = valeurs[:, :3], np.maximum(valeurs[:, 3], RAYON_MIN), valeurs[:, 4]
        if chemin[-1] - chemin[0] < niveau["minimum"] and chemin[0] > 3 * rayons[neurone]:
            continue
        larges = np.minimum(larges, np.where(chemin < 3 * rayons[neurone], 2.2, 1.6))  # près du corps, le relevé mesure le corps lui-même
        gardes = swc.alleger(points, niveau["finesse"])
        tuyaux.append(formes.tuyau(points[gardes], larges[gardes], chemin[gardes], neurone, niveau["cotes"]))
    return formes.assembler(tuyaux)


def corps_cellulaire(centre, rayon, departs):
    """Une boule qui s'étire vers ses branches, comme dans un vrai neurone pyramidal."""
    champ = formes.Champ(PAS)

    def distance(p):
        d = np.linalg.norm(p, axis=-1) - rayon * 0.92
        for bout, large in departs:
            d = formes.fondre(d, formes.distance_cone(p, bout * 0.1, bout, rayon * 0.46, large), 3.0)
        return d

    etendue = np.abs(np.array([b for b, _ in departs] + [[rayon] * 3])).max(axis=0) + rayon * 0.5
    champ.ajouter(-etendue, etendue, distance)
    grille = openvdb.FloatGrid(champ.bande)
    for cle, bloc in champ.blocs.items():
        grille.copyFromArray(bloc, ijk=tuple(c * formes.CASE for c in cle))
    points, quads = grille.convertToQuads(isovalue=0)
    return np.asarray(points, float) * PAS + centre, np.asarray(quads, np.int64)


def departs_de(traits, centre, rayon):
    """Où les plus grosses branches quittent le corps."""
    sorties = []
    for valeurs, _ in traits:
        ecarts = np.linalg.norm(valeurs[:, :3] - centre, axis=1)
        if ecarts[0] > rayon * 1.3:
            continue
        loin = np.flatnonzero(ecarts > rayon + CONE)
        rang = int(loin[0]) if loin.size else int(ecarts.argmax())
        if ecarts[rang] > rayon * 1.25:
            sorties.append((valeurs[rang, :3] - centre, float(np.clip(np.median(valeurs[max(0, rang - 4):rang + 1, 3]), 0.3, 1.8))))
    return sorted(sorties, key=lambda s: -s[1])[:RACINES]


def vers_blender(points):
    return np.column_stack([points[:, 0], -points[:, 2], points[:, 1]]) / 1000  # Z en haut dans Blender, millimètres


def poser(nom, points, faces):
    maillage = bpy.data.meshes.new(nom)
    maillage.from_pydata(vers_blender(points).tolist(), [], faces.tolist())
    maillage.validate()
    maillage.polygons.foreach_set("use_smooth", np.ones(len(maillage.polygons), bool))
    objet = bpy.data.objects.new(nom, maillage)
    bpy.context.scene.collection.objects.link(objet)
    return objet


def lire_points(objet):
    valeurs = np.empty(len(objet.data.vertices) * 3, np.float32)
    objet.data.vertices.foreach_get("co", valeurs)
    x, y, z = valeurs.reshape(-1, 3).T.astype(float) * 1000
    return np.column_stack([x, z, -y])


def regler(objet, chemin, neurone, rayon, couches):
    """Texture : chemin et neurone. Couleur : teinte, rayon, couche."""
    maillage = objet.data
    indices = np.empty(len(maillage.loops), np.int32)
    maillage.loops.foreach_get("vertex_index", indices)
    carte = maillage.uv_layers.new(name="UVMap")
    v = (neurone + 0.5) / NEURONES_MAX
    carte.data.foreach_set("uv", np.column_stack([np.clip(chemin / CHEMIN_MAX, 0, 1), 1 - v])[indices].astype(np.float32).ravel())  # l'export retourne v
    teinte = np.array([0.5 + 0.5 * noise.noise(Vector((n * 7.3, 1.7, 0.3))) for n in range(NEURONES_MAX)])[neurone]
    couleur = maillage.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    couleur.data.foreach_set("color", np.column_stack([teinte, np.clip(rayon / RAYON_MAX, 0, 1), couches[neurone] / COUCHES_MAX, teinte * 0 + 1]).astype(np.float32).ravel())
    maillage.color_attributes.active_color = couleur
    maillage.color_attributes.render_color_index = 0


def modifier(objet, nom, genre, **reglages):
    outil = objet.modifiers.new(nom, genre)
    for cle, valeur in reglages.items():
        setattr(outil, cle, valeur)
    bpy.context.view_layer.objects.active = objet
    bpy.ops.object.modifier_apply(modifier=nom)


def main():
    source, dossier, nom = sys.argv[sys.argv.index("--") + 1:][:3]
    with np.load(source) as archive:  # lu une seule fois : chaque accès à l'archive relit tout le tableau
        donnees = {cle: archive[cle] for cle in archive.files}
    niveau = NIVEAUX[nom]
    traits, corps, rayons, couches = lire_traits(donnees), donnees["corps"], donnees["rayons"], donnees["couches"]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    morceaux = []
    for rang, (centre, rayon) in enumerate(zip(corps, rayons)):
        points, quads = corps_cellulaire(centre, rayon, departs_de([t for t in traits if t[1] == rang], centre, rayon))
        objet = poser(f"corps-{rang}", points, quads)
        modifier(objet, "lissage", "SMOOTH", factor=0.4, iterations=3)
        modifier(objet, "allegement", "DECIMATE", ratio=min(1, niveau["corps"] / (len(quads) * 2)))
        places = lire_points(objet)
        ecarts = np.linalg.norm(places - centre, axis=1)
        regler(objet, np.maximum(0, ecarts - rayon), np.full(len(places), rang), np.where(ecarts < rayon * 1.4, RAYON_MAX, 1.5), couches)
        morceaux.append(objet)
    for objet in morceaux:
        objet.select_set(True)
    bpy.context.view_layer.objects.active = morceaux[0]
    bpy.ops.object.join()
    morceaux[0].name = "corps"
    forme = branches(traits, corps, rayons, niveau)
    regler(poser("branches", forme.points, forme.faces), forme.chemin, forme.tige.astype(int), forme.rayon, couches)
    for objet in bpy.data.objects:
        objet.select_set(True)
    Path(dossier).mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(Path(dossier) / f"cortex-{nom}-brut.glb"), export_format="GLB", export_apply=True, export_yup=True, export_normals=True, export_texcoords=True,
        export_materials="NONE", export_animations=False, export_vertex_color="ACTIVE",
    )
    print("RAPPORT " + json.dumps({o.name: sum(len(f.vertices) - 2 for f in o.data.polygons) for o in bpy.data.objects}))


if __name__ == "__main__":
    main()

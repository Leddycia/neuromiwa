"""La limite entre les lobes frontal et pariétal, relevée à la main sur nos plis, côté par côté.

Tout est en points de 1 mm : x de gauche à droite, y de l'arrière vers l'avant, z de bas en haut.
Le sillon central se reconnaît sur la surface de la matière blanche, où les plis restent ouverts.
"""
from dataclasses import dataclass


@dataclass(frozen=True)
class Lignes:
    milieu_x: float  # axe autour duquel se mesurent les angles de la face externe
    sens: int  # vers l'extérieur du cerveau : -1 à gauche, 1 à droite
    central: tuple[tuple[float, float], ...]  # sillon central, de la scissure latérale au sommet : (y, angle en degrés)
    interne: tuple[tuple[float, float], ...]  # face interne, du sommet au corps calleux : (y, z)


HAUTEUR_AXE = 62.0
GAUCHE = Lignes(
    48.0, -1,
    ((92, -60), (92, -7), (92, 1), (94.5, 9), (96, 17), (95, 24), (91.5, 32), (90, 38), (87.5, 45), (85.5, 52), (84.6, 58), (84.6, 63), (84, 69),
     (82.5, 73.2), (79, 74.5), (77, 76.5), (75, 79.5), (72, 83), (69.5, 87), (67.5, 92), (66, 98), (66.5, 104), (66, 111), (61, 116), (60, 121)),
    ((60, 118), (60, 107), (62, 98), (68, 89), (80, 83), (95, 78), (106, 77), (110, 72), (108, 62), (104, 50), (104, -20)))
DROITE = Lignes(
    84.0, 1,
    ((90, -60), (90, -20), (88.5, -10), (88, -6), (90, -1), (91.5, 4), (90.7, 10), (90.5, 16), (87.5, 20), (84, 24), (82.8, 30), (82.6, 38), (84, 43),
     (86.4, 48.5), (84.5, 53.5), (81, 58), (79, 61), (78.8, 66), (77, 70.5), (73, 72.5), (70, 76), (69.3, 82), (70, 89), (69.7, 96), (69.5, 101), (65, 107), (62, 112)),
    ((62, 118), (62, 104), (64, 97), (67, 92), (75, 88), (88, 86), (100, 82), (105, 78), (105, 71), (101, 64), (98, 54), (98, -20)))

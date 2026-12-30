# Le petit cerveau du repère « Vous êtes ici »

Dessine le petit cerveau affiché en haut à gauche des vues, avec la zone où se trouve le visiteur. Il est calculé à partir de notre modèle 3D : les plis et les limites des lobes sont ceux du cerveau que l'on visite.

- **La vue** : le côté droit, l'avant à droite, sans perspective. C'est le côté que montre la première image du site. Pour une partie gauche, la zone est la même, et le nom écrit à côté précise le côté.
- **Dans le cerveau** : le point est à la vraie place du visiteur, vue de côté. Le nom est celui de la partie extérieure la plus proche : un lobe, le cervelet ou le tronc cérébral. L'insula et la face interne des hémisphères n'ont que le nom de leur hémisphère.
- **Dans les autres vues** : la zone montre d'où vient le tissu. Le fragment de cortex et la synapse viennent d'un lobe temporal. Le neurone vient du cortex, sans lieu plus précis dans nos sources. Les trois protéines sont réunies pour l'image. Pour ces deux vues, tout le cortex s'allume, sans point.

| Fichier | Rôle |
|---|---|
| `dessiner.mjs` | Regarde le modèle de côté, éclaire les plis et relève chaque zone |
| `contours.mjs` | Suit le bord d'une zone et retire les points inutiles |

## Refaire le dessin

À refaire si le modèle 3D du cerveau ou les lobes changent. Depuis la racine du projet, environ deux secondes :

```powershell
node pipeline\situation\dessiner.mjs essais\l3-cerveau-complet\modeles\cerveau-300k.glb essais\l3-cerveau-complet\modeles\lobes-300k.json assets\situation\cerveau.webp packages\scenes\src\situation.json
```

Mettez ensuite le poids et l'empreinte de l'image à jour dans `assets/manifest.json`.

Tests, depuis ce dossier : `node --test dessiner.test.mjs`.

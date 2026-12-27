# pipeline/miroir

Dessine la face « machine » du Miroir : l'image de l'entrée du site et le panorama de circuits de la visite. C'est une illustration, tirée de la forme du cerveau. Elle ne montre aucun modèle d'IA réel.

```powershell
.venv\Scripts\python.exe pipeline\miroir\fabriquer.py
```

À relancer si l'image `assets/affiches/affiche.webp` change. Le script met aussi le manifeste à jour. Tests : `python -m unittest test_fabriquer`, depuis ce dossier.

Les navigateurs gardent ces images un an. Après une nouvelle fabrication, changer le nom du dossier publié (`miroir-v2`) dans `apps/web/scripts/preparer.mjs`, `apps/web/app/site.css` et `apps/web/src/Entree.tsx`. Puis refaire l'image de partage des liens, une par langue, tirée de l'entrée du site :

```powershell
pnpm build
node apps\web\scripts\servir.mjs 4180
node apps\web\scripts\partage.mjs http://localhost:4180
```

**Lot** : 5

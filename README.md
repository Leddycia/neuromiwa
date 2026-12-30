# NEUROMIWA

> **Tous droits réservés, © 2026 Angie-Reyna Leddycia Saint-Vil.** Ce dépôt se consulte, il ne se réutilise pas : toute utilisation demande d'abord une autorisation écrite ou une licence payante. Contact : [svarl.dev](https://svarl.dev/fr/contact.html). Conditions complètes : [LICENSE](LICENSE).
>
> **All rights reserved.** You may read this repository, not reuse it. Any use requires prior written permission or a paid license from the owner.

**Entrez dans le cerveau. Comprenez l'IA.**
*Antre nan sèvo a. Konprann IA.*
*Step inside the brain. Understand AI.*

Plateforme web immersive : on descend du cerveau entier jusqu'aux atomes, et aux étages clés un miroir montre l'équivalent dans la machine, avec ce qui se ressemble et ce qui diffère.

**Voir le site** : [neuromiwa.vercel.app](https://neuromiwa.vercel.app)

## Un projet personnel

Neuromiwa est un travail personnel d'Angie-Reyna Leddycia Saint-Vil, né de ses recherches et de ses débuts vers la neurotechnologie. Il rejoint deux des axes de [son portfolio](https://svarl.dev/fr/index.html) : modéliser l'activité neuronale et étudier la perception en environnement immersif. Il part d'une question : qu'est-ce que le cerveau et l'intelligence artificielle partagent vraiment ? Les réponses viennent de publications scientifiques, toutes citées dans [la bibliothèque](docs/07-bibliotheque.md).

*Neuromiwa is a personal project by [Angie-Reyna Leddycia Saint-Vil](https://svarl.dev), born from personal research and first steps into neurotechnology.*

## Où en est le projet

| Étape | Résultat |
|---|---|
| [Première forme du cerveau](essais/l1-premiere-forme/RESULTAT.md), tirée d'une IRM réelle | Réussi |
| [Téléphone de référence](tests/telephone/RESULTAT.md), Galaxy A16 | 59 images par seconde pendant 10 minutes |
| [Cerveau complet](essais/l3-cerveau-complet/RESULTAT.md) | 23 structures nommées, décor du crâne et du tissu |
| [Socle du site](apps/web/RESULTAT.md) | Moteur, cartes, français, créole haïtien et anglais |
| [Le cerveau face à l'IA](apps/web/RESULTAT-LOT5.md) | 59 images par seconde sur le téléphone de référence |
| [De la peau au cortex](apps/web/RESULTAT-LOT6.md) | 46 images par seconde au plus bas sur le téléphone de référence |
| [Au cœur d'un neurone](apps/web/RESULTAT-LOT7.md) | 58 images par seconde pendant la plongée, 60 devant le neurone |
| [Face à une synapse](apps/web/RESULTAT-LOT8.md) | 41 images par seconde au plus bas sur le téléphone de référence, moins de 30 quand il est très chaud |
| [Changer la force d'une synapse](apps/web/RESULTAT-LOT9.md) | Contrôlé sur ordinateur, pas encore mesuré sur le téléphone de référence |
| [Des canaux jusqu'aux atomes](apps/web/RESULTAT-LOT10.md) | Contrôlé sur ordinateur, pas encore mesuré sur le téléphone de référence |
| [Les faisceaux de fibres, les grandes artères et les couches du cortex](apps/web/RESULTAT-LOT11.md) | Contrôlé sur ordinateur, pas encore mesuré sur le téléphone de référence |
| [Femmes et hommes : le graphique à curseur](apps/web/RESULTAT-LOT12.md) | Contrôlé sur ordinateur, pas encore essayé sur le téléphone de référence |
| [Les lobes du cortex](pipeline/lobes/README.md), à gauche et à droite | Contrôlé sur ordinateur, pas encore essayé sur le téléphone de référence |
| [Le repère « Vous êtes ici »](pipeline/situation/README.md), dans le cerveau et dans les quatre autres vues | Contrôlé sur ordinateur, pas encore essayé sur le téléphone de référence |

La suite : la première version complète.

## Comprendre le projet

- [Socle scientifique](docs/02-science.md) : comparaisons et verdicts, chiffres, sources
- [Architecture](docs/03-architecture.md) : technique, budgets, accessibilité, sécurité
- [Bibliothèque](docs/07-bibliotheque.md) : toutes les sources citées

| Dossier | Contenu |
|---|---|
| `apps/web` | Le site |
| `packages` | Moteur, scènes, simulations, fiches, composants |
| `pipeline` | De l'IRM au modèle 3D léger |
| `assets` | Manifeste des origines et licences |
| `essais` | Un dossier par essai |
| `tests` | Parcours, téléphone, flashs, dépendances |

## Règles du projet

- Aucune comparaison sans source ni verdict.
- On s'inspire des autres modèles pour les faits et les idées, on ne copie pas leurs formes.
- Aucun modèle 3D sans origine et licence notées ; données de départ CC BY et CC0 seulement.
- Tout contenu existe aussi sans 3D.
- Jamais plus de trois flashs par seconde.
- Français, créole haïtien et anglais avancent ensemble.

## Installer et contrôler

Node 22.12 ou plus récent, et pnpm.

```powershell
pnpm install --ignore-scripts
```

```powershell
pnpm controler
```

`pnpm controler` vérifie les types, les tests, la construction et les parcours. `pnpm servir` ouvre ensuite le site construit sur http://localhost:4180. Vercel publie chaque envoi sur `main`, avec les en-têtes de sécurité de [vercel.json](vercel.json).

## Licence

Neuromiwa appartient à Angie-Reyna Leddycia Saint-Vil et n'est pas un logiciel libre. Installer, copier, modifier, héberger, vendre ou réutiliser ce projet, ses modèles 3D, ses fiches ou ses textes demande une autorisation écrite ou une licence payante, **avant** de commencer. Voir [LICENSE](LICENSE), et passer par [la page de contact](https://svarl.dev/fr/contact.html).

Les éléments de tiers gardent leur propre licence : voir [CREDITS.md](CREDITS.md).

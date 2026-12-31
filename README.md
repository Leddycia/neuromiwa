# NEUROMIWA

**English** · [Français](README.fr.md)

> **All rights reserved, © 2026 Angie-Reyna Leddycia Saint-Vil.** You may read this repository, not reuse it: any use requires prior written permission or a paid licence. Contact: [svarl.dev](https://svarl.dev/contact.html). Full terms: [LICENSE](LICENSE).

**Step inside the brain. Understand AI.**
*Antre nan sèvo a. Konprann IA.*
*Entrez dans le cerveau. Comprenez l'IA.*

An immersive web platform: you travel from the whole brain down to the atoms, and at key levels a mirror shows the equivalent in AI, with what is similar and what differs.

**See the site**: [neuromiwa.svarl.dev](https://neuromiwa.svarl.dev)

## A personal project

Neuromiwa is a personal project by Angie-Reyna Leddycia Saint-Vil, born from personal research and first steps into neurotechnology. It connects with two of the themes of [the author's portfolio](https://svarl.dev): modelling neural activity and studying perception in immersive environments. It starts from one question: what do the brain and artificial intelligence really share? The answers come from scientific publications, all cited in [the library](docs/07-bibliotheque.md).

The detailed documents linked below are in French.

## What you will find on the site

- Five 3D views: the brain, the cortex, a neuron, a synapse and molecules.
- 48 information cards and 8 comparisons between the brain and AI, with their sources and a verdict for each comparison.
- A 15-question quiz.
- An [adjustable neuron](https://neuromiwa.svarl.dev/en/neurone-reglable/): visitors change the current and the channels, and see the response. The same calculation exists [in Python](calculs/neurone/README.md), and a test compares the two.
- An [AI to train](https://neuromiwa.svarl.dev/en/entrainer-ia/): visitors choose the examples, watch the error go down and the weights change, then try a new mango. The same calculation exists [in Python](calculs/apprentissage/README.md), and a test compares the two.
- A [real EEG](https://neuromiwa.svarl.dev/en/eeg/), eyes closed then eyes open: visitors separate slow and fast waves and compare their strength. The calculation is verified [in Python](calculs/eeg/README.md).
- Three languages, French, Haitian Creole and English, and a version without 3D.
- A [Project and method](https://neuromiwa.svarl.dev/en/projet/) page: who makes the site, how it is made, where the data comes from, its limits and all the sources.

## Where the project stands

| Stage | Result |
|---|---|
| [First shape of the brain](essais/l1-premiere-forme/RESULTAT.md), taken from a real MRI scan | Passed |
| [Reference phone](tests/telephone/RESULTAT.md), Galaxy A16 | 59 frames per second for 10 minutes |
| [Complete brain](essais/l3-cerveau-complet/RESULTAT.md) | 23 named structures, with the skull and tissue as scenery |
| [Foundation of the site](apps/web/RESULTAT.md) | Engine, cards, French, Haitian Creole and English |
| [The brain facing AI](apps/web/RESULTAT-LOT5.md) | 59 frames per second on the reference phone |
| [From the skin to the cortex](apps/web/RESULTAT-LOT6.md) | 46 frames per second at the lowest on the reference phone |
| [Inside a neuron](apps/web/RESULTAT-LOT7.md) | 58 frames per second during the dive, 60 in front of the neuron |
| [Facing a synapse](apps/web/RESULTAT-LOT8.md) | 41 frames per second at the lowest on the reference phone, under 30 when it is very hot |
| [Changing the strength of a synapse](apps/web/RESULTAT-LOT9.md) | 42 frames per second at the lowest on the reference phone |
| [From the channels to the atoms](apps/web/RESULTAT-LOT10.md) | 60 frames per second in front of the channels, 47 at the lowest on the way back up to the synapse |
| [Fibre bundles, major arteries and layers of the cortex](apps/web/RESULTAT-LOT11.md) | 60 frames per second in front of the arteries and the cortex, 52 during the first dive to the cortex |
| [Women and men: the slider chart](apps/web/RESULTAT-LOT12.md) | 58 frames per second on the reference phone, with gestures sent by Chrome rather than a real finger |
| [The lobes of the cortex](pipeline/lobes/README.md), left and right | Checked on a computer, not yet tried on the reference phone |
| [The "You are here" marker](pipeline/situation/README.md), in the brain and in the four other views | Checked on a computer, not yet tried on the reference phone |

The first complete version is online. Still to be measured on the reference phone: the lobes, the marker, and the first dive to the cortex. That dive was fixed on 29 December 2026 and must be measured again on a cool phone.

## Understand the project

- [Scientific foundation](docs/02-science.md): comparisons and verdicts, figures, sources
- [Architecture](docs/03-architecture.md): technical design, budgets, accessibility, security
- [Library](docs/07-bibliotheque.md): all the sources cited

| Folder | Contents |
|---|---|
| `apps/web` | The site |
| `packages` | Engine, scenes, simulations, cards, components |
| `pipeline` | From the MRI scan to the lightweight 3D model |
| `calculs` | The scientific calculations in Python, compared with those of the site |
| `assets` | Record of origins and licences |
| `essais` | One folder per trial |
| `tests` | User journeys, phone, flashes, dependencies |

## Project rules

- No comparison without a source and a verdict.
- Other models inspire the facts and ideas; their shapes are not copied.
- No 3D model without a recorded origin and licence; source data under CC BY and CC0 only.
- All content also exists without 3D.
- Never more than three flashes per second.
- French, Haitian Creole and English move forward together.

## Install and check

Node 22.12 or later, and pnpm.

```powershell
pnpm install --ignore-scripts
```

```powershell
pnpm controler
```

`pnpm controler` checks the types, the tests, the build and the user journeys. `pnpm servir` then opens the built site at http://localhost:4180. Vercel publishes every push to `main`, with the security headers from [vercel.json](vercel.json).

On every push, [GitHub](.github/workflows/controles.yml) runs its own check of the types, the tests, the build, the text pages in Chrome and the Python calculations. The 3D views need a graphics card, so they are checked on the computer with `pnpm controler`. These checks report a problem; they do not block publication.

## Licence

Neuromiwa belongs to Angie-Reyna Leddycia Saint-Vil and is not free software. Installing, copying, modifying, hosting, selling or reusing this project, its 3D models, its cards or its texts requires written permission or a paid licence, **before** you start. See [LICENSE](LICENSE), and use [the contact page](https://svarl.dev/contact.html).

Third-party material keeps its own licence: see [CREDITS.md](CREDITS.md).

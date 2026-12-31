# How to write a project

## From a proposal to a panel

A proposal has pages of context and the panel has 45 words and a few steps. Look for these answers.

| Question | Goes to |
|---|---|
| Which problem exists, and why does it matter? | first sentence of `text` |
| What does the project do that others do not? | second sentence of `text` |
| What will exist at the end? | third sentence of `text` |
| Which actions happen, in which order? | `steps` |
| Which method or material makes each action specific? | `text` of each step |
| Which stages of the laboratory does it use? | `stages` |

Specific objectives are a good start for the steps, but they often mix two actions or repeat a method. Join what happens in the same equipment and separate what a visitor would imagine as two scenes.

## Fields

| Field | Limit | How to write it |
|---|---|---|
| `id` | 2 to 12 lowercase letters or digits | Short and permanent, because it is part of a link |
| `short` | 34 characters | Name for the card, 3 to 5 words, understood by anyone |
| `title` | 95 characters | One direct sentence without a colon. Shorten the official title and keep its meaning |
| `icon` | a drawing | The object that identifies the project |
| `stages` | from 1 to 6 | `mol` molecular structure, `prop` physical properties, `eq` equilibrium modeling, `sep` separation process, `sim` process simulation, `lca` life cycle assessment |
| `grant` | | Programme and number, for example Fondecyt 1240931 |
| `period` | | `2024 to 2028` |
| `investigator` | | The person responsible for the project |
| `collaborators` | | Names separated by commas |
| `text` | 35 to 62 words | Three sentences, problem, approach and result |
| `steps` | 3 to 5 | `icon`, `title` up to 26 characters and `text` up to 90 |

The title of a step starts with a verb, for example "Design the absorbent" or "Measure the reaction". Its text is one sentence that ends with a full stop and names something real, such as a catalyst, a model, a software or a scale. Subscripts are written `CO<sub>2</sub>`, and colons and long dashes are avoided.

## An example of the change

The objective of a proposal says *"To evaluate, by means of computational tools and experimental validation, the performance of functionalized deep eutectic solvents for the chemical absorption of carbon dioxide from post-combustion streams."*

The panel divides it into two steps.

- **Design the absorbent.** Functionalized deep eutectic solvents, as liquids or encapsulated.
- **Capture CO<sub>2</sub>.** Repeated capture and release cycles with the same solvent.

## Which drawing for which step

| The step is about | Drawing |
|---|---|
| Design or choice of a solvent, interactions, COSMO-RS | `mol` |
| Density, viscosity, PC-SAFT parameters | `prop` |
| Solubility, phase diagrams, screening | `eq` |
| Liquid extraction, two phases, recovery | `sep` |
| Extraction with supercritical CO<sub>2</sub> | `sfe` |
| Raw material from plants | `plant` |
| Absorption of a gas | `co2` |
| Catalysis, a packed reactor | `react` |
| Fermentation | `aro` |
| Strains and cultures | `yeast` |
| Enzymes and proteins, docking, simulation | `enz` |
| Enzymatic reaction in a liquid | `bio` |
| Kinetics, comparison of model and data | `kin` |
| Distillation, Aspen Plus, scale-up on the computer | `sim` |
| Environmental and economic assessment | `lca` |
| Prototype, pilot plant, demonstration | `proto` |

When the card and one step need the same object, both can use it. Two steps cannot.

## What to look at in the figure

1. A person from another field understands the project by reading only the titles of the steps.
2. The steps are in the real order of the work, and the drawing of each one shows its action.
3. The texts of the steps have a similar length, with three lines at most.
4. The card fits in two lines.
5. Names, grant and years are the ones that the user gave.
6. In the slide, no text goes out of its place when the font is installed.

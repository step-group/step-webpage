# Drawing guide

## Two kinds of drawing

| | Illustration | Flat icon |
|---|---|---|
| Use | Main choices, stages, projects and steps | Secondary areas, lists |
| Canvas | 120 x 120, or 72 x 72 for simple step icons | 72 x 72 |
| Look | Gradients, dark outline, reflection and shadow | One color, line of 2.6, fills at 22 % |
| Color | Fixed colors of the library | `currentColor`, given by the page |
| Names | `research-name`, `step-name` | `area-name` |

Do not mix both kinds in the same row. When a page has a main group and a secondary group, the first takes illustrations and the second flat icons, because detail everywhere hides the colors of the STEP line.

## Canvas

- Leave 6 to 10 units free at each side. The object fills about 100 units of height or width.
- The floor is at y = 108 and the shadow is an ellipse at y = 110 to 112, `#dfe8ec`, a little wider than the object. Sheets of paper and flat objects have no shadow.
- The main object is in the center or slightly to the left. Helpers go to the right or above.
- Things are read from left to right, so the raw material enters at the left and the product leaves at the right.

## Light and lines

- Light comes from the left. Every vertical body uses a horizontal gradient that is dark at the borders and light at one third.
- Contours use `#24485b` with a line of 1.4, and inner details the same color with .9. There is never a black line.
- Glass has a white reflection on its left side, a line of 2.5 to 3 with opacity .8.
- A liquid has a flat ellipse of a lighter tone on its surface, 3 units high.
- Line ends and corners are round.

## Materials

| Fill | What it means | Examples |
|---|---|---|
| `gGlass` | Glass, or the empty part of a vessel | flask, vessel, column |
| `gTeal` | Solvent, aqueous phase, plant, packed bed | extraction, leaves |
| `gSand` | Organic phase, broth, product, extract | fermentation, separator |
| `gBlue` | Water, liquid system, cold side | flask of biocatalysis, condenser |
| `gSteel` | Steel | lids, reactors, columns of a flowsheet |
| `gNavy` | Heavy equipment, screens | motor, cylinder, monitor |
| `gPage` | Paper, instrument faces | sheets, gauges |
| `gSurf` | Molecular surface, from teal to amber | molecular structure |
| `gLens` | Region of two phases | phase diagrams |
| `sNavy` `sTeal` `sSand` `sWhite` | Spheres, for atoms and particles | molecules |

In molecules navy is the central atom, teal the carbon chain, sand the oxygen or the functional group and white the hydrogen. Pipes and shafts are `#5e7785` with a line of 3. Process streams are `#0073b1` with a line of 2 and an arrowhead `mA`. Curves of data are `#0073b1` and `#e0a03a`. Text without words is made of lines in `#a9bcc7`.

A drawing uses four or five materials, and amber covers less than a third of it, because it is the accent.

## The kit

`scripts/step_draw.py` has these pieces. Open the file to see their arguments.

| Group | Pieces |
|---|---|
| Molecules | `ball` `bond` `molecule` `water` `co2` `chain` `ring` `helix` |
| Equipment | `vessel` `lid` `stirrer` `column` `cylinder` `flask` `gauge` `exchanger` `pipe` `arrow` |
| General | `shadow` `shine` `page` `lines` `leaf` `group` `save` |

A stirred extractor with two phases needs five lines.

```python
from step_draw import *
body = shadow(60, 112, 34)
body += vessel(30, 28, 60, 76, [(23, "gSand", "#fdf1d8"), (36, "gTeal", "#c9ece6")])
body += lid(25, 20, 70) + stirrer(60, 29, 80)
body += ball(42, 60, 2.6, "sTeal") + ball(74, 91, 2.2, "sSand") + shine("M36 34v58")
save("research-extractor", body)
```

`examples/draw_flavonoids.py` is a complete case with two drawings, and `examples/research-sfe.svg` and `examples/research-plant.svg` are its results.

## What to look at in the review sheet

1. Does it belong to the family of the last row, in line, light, colors and amount of detail?
2. Can you say what it is at 66 px?
3. Is the science right? Check the order of the equipment, the direction of the streams, the shape of the molecule and the position of the points on a curve.
4. Do the objects stand on the same floor?
5. Do two parts touch or overlap by accident? Two molecules that touch look like one longer molecule.
6. Is something cut by the edge of the canvas?
7. What can be removed without losing the message? Remove it.

## Problems that appeared and their solution

| Problem | Solution |
|---|---|
| Points of a tie line outside the curve | Calculate the points from the equation of the curve and do not place them by eye |
| A pen or a leaf cut at the right side | Scale it to 85 % and move it inside the canvas |
| Drawings without color on a page | `defs.svg` was not included, or its svg was hidden with `display:none` |
| Colors change between two drawings of a page | A drawing defined its own gradient with an id that was already used |
| Icons look heavy together | Secondary icons must be flat |

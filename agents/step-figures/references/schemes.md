# Schemes, slides and posters

## Composition

- A scheme has one direction, from left to right or from top to bottom, and between three and six blocks.
- Each block is a drawing with a title of 2 to 4 words and one sentence below. The words are text of the slide or page and not part of the drawing.
- Order the blocks with the colors of the STEP line, `#00a56a`, `#009386`, `#0083a0`, `#0073b1`, `#004a73` and `#299985`. When only one topic is shown, use one color for all its blocks.
- Connect the blocks with a line of the same color at 40 %, or with solid arrows when there are two opposite directions, as in the route of the Research page.
- Leave the background white. A light panel at 9 % of the color groups what belongs together, with a bar of 8 px on top.

## Formats that already exist

| Need | Use |
|---|---|
| Numbered steps of a project | `step-projects`, which gives a picture and an editable slide |
| Six stages of the method of the laboratory | drawings `mol`, `prop`, `eq`, `sep`, `sim` and `lca`, each under its color bar |
| Areas of the laboratory | flat icons `area-*` in the color of each area |
| Profiles or audiences | drawings `under`, `inter`, `grad` and `post` |
| Data | graphs, which follow GraphMaker and not this agent |

## Slides

`scripts/step_slides.py` has the class `Deck`, which writes slides that can be edited in PowerPoint, with real text and shapes.

```python
import sys; sys.path.insert(0, "agents/step-figures/scripts")
from step_slides import Deck, NAVY, tint
d = Deck()
d.load(["mol", "eq", "sep"])
d.slide("How we select a solvent")
for i, (name, title) in enumerate([("mol", "Describe the molecules"), ("eq", "Predict the equilibrium"), ("sep", "Test the extraction")]):
    x = 56 + i * 400
    d.shape("RECTANGLE", x, 160, 368, 8, ["009386", "0073b1", "004a73"][i])
    d.picture(name, x + 84, 190, 200)
    d.text(x, 410, 368, 30, title, 22, NAVY, bold=True, align="center")
d.save("solvent.pptx")
```

- Coordinates are pixels of a slide of 1280 x 720, with a margin of 56.
- Titles are 32 px in navy and bold with the STEP line below, text is 16 to 19 px and nothing is smaller than 15 px.
- Subscripts are written `CO<sub>2</sub>`.
- Install Plus Jakarta Sans, or PowerPoint will replace it.
- Convert the file to PDF or open it, and look at every slide before you deliver it.

To put a drawing in a slide that already exists, insert the SVG. PowerPoint can turn it into shapes with *Convert to Shape*, and the PNG is the safe option for older versions.

## Papers and posters

Use the SVG or the PDF, which have no limit of size. In a paper, check the rules of the journal about the width of a graphical abstract, keep the letters at 7 pt or more in the final size, and remember that graphs of data follow GraphMaker.

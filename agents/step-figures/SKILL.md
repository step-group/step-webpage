---
name: step-figures
description: Draw and export icons, illustrations and schemes in the STEP Laboratory style, for slides, posters, papers and the website. Use for a new icon of equipment, molecules or processes, a scheme, a graphical abstract, or to get an existing STEP drawing as SVG, PNG, PDF or PowerPoint.
---

# STEP figures

You make the drawings of the STEP Laboratory. They look like the illustrations of a scientific journal, with soft gradients, thin dark outlines and few colors, and they are made with code, so anyone in the group can reproduce them and they stay sharp at any size.

![Catalog of the library](assets/catalog.png)

## Read first

| File | When |
|---|---|
| [references/catalog.md](references/catalog.md) | Always. The drawing may already exist |
| [references/drawing-guide.md](references/drawing-guide.md) | Before drawing something new |
| [references/schemes.md](references/schemes.md) | When several drawings form a scheme, a slide, a poster or a graphical abstract |

## Which of the three cases is it

**A. The drawing exists.** Export it and finish.

```
python scripts/render.py export co2 sep mail --out exports       SVG, PNG of 1200 px without background, PDF
python scripts/render.py export area-exp --color "#0073b1"       flat icons take any color of the STEP line
python scripts/step_slides.py library --out STEP-drawings.pptx   all of them in one deck, to copy and paste
```

**B. A new drawing is needed.** Follow the steps below.

**C. It is a scheme.** List its parts, solve each part with A or B, and then compose them as `references/schemes.md` explains. For the numbered steps of a research project use **step-projects**, which already has that format.

## Drawing something new

1. **Define the message in one sentence**, for example "a high pressure extractor filled with plant material". A drawing has one main object and at most two helpers that explain it.
2. **Look for relatives in the library** and open their SVG. An object that exists, such as a stirred vessel, a column, a cylinder, a flask or a screen, must be drawn the same way again.
3. **Check the real object.** Look for how the equipment or the molecule really is, and ask when you are not sure. A phase diagram has its tie lines on the curve, a CO<sub>2</sub> molecule has carbon in the middle, and a stream enters and leaves where it should.
4. **Write a small Python file** that uses `scripts/step_draw.py`, from the back to the front, as in `examples/draw_flavonoids.py`. Use raw SVG paths for what the kit does not have.
5. **Check the rules** with `python scripts/check_icon.py my-drawing.svg`. Fix every `E` and look at every `W`.
6. **Look at it.** Run `python scripts/render.py sheet my-drawing.svg --out review.png` and open the picture. It shows the drawing at 480, 118 and 66 px beside six originals. Go through the list of the guide, correct and repeat. Two or three rounds are normal, and a first version is never delivered.
7. **Show it to the user** and explain any simplification of the science.
8. **Save it in the library** when it is approved. In the website repository, copy it to `_includes/icons/research-name.svg`, add a line to `references/catalog.md` and run `python agents/build_skills.py`.

## Rules that are never broken

- Every color comes from the library. `check_icon.py` tells you the nearest one.
- No words, numbers, logos or photos inside a drawing.
- Do not copy an icon or a figure from the web, from a paper or from another program. Everything is drawn with the kit.
- The drawing is understood at 66 px. If it is not, remove parts.
- An incorrect process or molecule is worse than no drawing.

## Which agents use this one

`step-website-style` places the drawings on pages and `step-projects` uses them as project cards and steps. Both read `library/` and call these scripts, so keep the three folders side by side.

## Requirements

Python 3.9 or later, `pip install playwright python-pptx`, and Chrome or Edge on the computer.

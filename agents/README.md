# STEP agents

Three agents that keep the graphic style of the STEP Laboratory. Each folder is complete and works in two ways, as an agent inside this repository and as an installable skill for Claude.

| Agent | Use it for | What it gives you |
|---|---|---|
| [`step-website-style`](step-website-style/SKILL.md) | A new page, or a change in an existing page, of the public website | A page with the same header, colors, texts and behavior as the others, checked on three screen sizes |
| [`step-figures`](step-figures/SKILL.md) | Icons, drawings and schemes for the website, slides, posters and papers | Drawings in the STEP style as SVG, PNG and PDF, and an editable PowerPoint library |
| [`step-projects`](step-projects/SKILL.md) | A new research project, its numbered steps, and the choice of the three highlighted projects | The project panel as picture, PDF and editable slide, and the update of the Research and Home pages |

## How they work together

```
   description of a project                    idea of a page
              |                                      |
        step-projects  ---- needs a page change ---> step-website-style
              |                                      |
              +------- needs a new drawing ----------+
                              |
                         step-figures      (owns the drawings, the colors of the drawings and the font)
```

- `step-figures` depends on nothing. The other two read its library and its scripts, so keep the three folders side by side.
- `step-projects` never draws and never edits page templates. It asks `step-figures` for drawings and `step-website-style` for anything beyond `_data/research.yml`.
- `step-website-style` never draws. It takes icons from the library or asks for new ones.

## How to use them

**In Claude Code**, open this repository and ask in plain words, for example "use step-projects to add this project". The short files in `.claude/agents/` point to these folders.

**As skills**, install the three `.skill` files. They can be built again at any moment with `python agents/build_skills.py`, which leaves them in `agents/dist/`.

**Without Claude**, the scripts also work by themselves. Every script explains its options with `--help`.

## Requirements

Python 3.9 or later and `pip install playwright python-pptx pyyaml`. The scripts use the Chrome or Edge of the computer. Jekyll is needed only to see the website before it is published. Slides use Plus Jakarta Sans, a free font from Google Fonts that must be installed on the computer.

## Keeping them up to date

1. The drawings live in `_includes/icons/`. After adding or changing one, run `python agents/build_skills.py`. It copies the drawings and the styles that the agents need, runs the checks, updates the picture of the catalog and builds the skills.
2. When a style decision changes, write it in `step-website-style/references/decisions.md` first, then change the pages.
3. Changes go in a branch and are published only when a principal investigator agrees.

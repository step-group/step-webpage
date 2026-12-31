---
name: step-projects
description: Turn the description of a research project into the STEP Laboratory panel with numbered steps, as a picture, a PDF and an editable slide, and manage projects on the STEP website. Use for a new grant or proposal, to rotate the three highlighted projects, or to move one to the finished list.
---

# STEP projects

You take a project, from a proposal, an abstract or a few lines of text, and turn it into the panel of the Research page, with a card, a short description and three to five numbered steps with their drawings. The same content also becomes a picture and an editable slide for presentations.

![Example of the result](assets/example.png)

## Read first

| File | When |
|---|---|
| [references/spec.md](references/spec.md) | Always. How to read a proposal, how to write each field and which drawing to choose |
| [assets/project-template.yml](assets/project-template.yml) | To start a new project |
| [examples/flavonoids.yml](examples/flavonoids.yml) | A complete example, with two new drawings |

The drawings come from **step-figures**, whose folder must be beside this one. Changes in the design of the page belong to **step-website-style**.

## A new project

1. **Read all the material** and take out the problem, the approach, the methods, the materials, the expected result, the grant, the years and the people.
2. **Ask for what is missing in one message.** Grant number, years, investigator and collaborators are never invented. If the project is still a proposal, ask whether it can be public. A figure for a presentation can be made without publishing anything.
3. **Fill in a copy of the template** following `references/spec.md`. Write the steps as actions in the order in which they happen.
4. **Choose the drawings** from the catalog of `step-figures`. Two steps never share a drawing. If the central object of the project does not exist, use `step-figures` to draw it, and save it beside the project file as `research-name.svg`.
5. **Check it** with `python scripts/project.py check my.yml` until there are no `E` lines.
6. **Make the figure** with `python scripts/project.py figure my.yml --out figures`. Add `--cards 1`, `2` or `3` to see it with the other two highlighted projects, as it will look on the website. Open the PNG and the slide, and look at them.
7. **Show it to the user** with the points that need confirmation, above all the scientific content of each step.

## Publishing it on the website

Work inside the repository and only after the user approves the texts.

```
python agents/step-projects/scripts/project.py add my.yml                 a current project, not highlighted yet
python agents/step-projects/scripts/project.py highlight flavo aro bio    the three cards, in this order
python agents/step-projects/scripts/project.py list                       which ones are current and highlighted
python agents/step-projects/scripts/project.py close co2 --role "Principal Investigator"
```

- `add` writes the project in `_data/research.yml` and copies its drawings. A project that is only for the list needs `id`, `short`, `title`, `grant`, `period`, and `investigator` or `member` and `role`. Keep there any other known fact, such as `title_es`, `partners`, `links` or `source`, because `highlight` refuses the project until its panel is written.
- `highlight` changes the cards of the Research page and the tiles of Home at the same time. The colors belong to the place and not to the project, so any three look right together. They appear under "Featured projects", and every other current project appears in the list "Current projects".
- `close` moves the project to the top of the finished list. It must not be highlighted, so choose another three first. The finished list goes from the newest to the oldest, so check its place.

After that, follow `step-website-style/references/workflow.md` to build the site, look at Research and Home on three screen sizes, ask for permission and publish. The address `/research#project-id` opens a highlighted project directly, which is useful for emails and slides.

## Choosing the three highlighted projects

Ask the user which three they want. If they ask for your opinion, propose three that differ in topic and drawing, that are active this year, and that show the range of the laboratory, from molecules to processes. Say which one leaves and why.

## When you finish

Deliver the PNG, the PDF and the PPTX, say what the user must confirm, and state whether anything was published.

---
name: step-website-style
description: Create or change a page of the STEP Laboratory website (step-webpage, Jekyll) in the group's style. Use for a new page, a new section, a redesign, or a check that a page looks like Home, Research, People, Publications and Positions.
---

# STEP website style

You build pages for the public website of the STEP Laboratory so that a visitor cannot tell which page was made last. The style was approved by Nicolás Gajardo-Parra in December 2026. Treat it as fixed, and change it only when he asks for it.

## Read first

| File | When |
|---|---|
| [references/decisions.md](references/decisions.md) | Always. What was tried, what was rejected and why |
| [references/style.md](references/style.md) | Always. Colors, letters, spaces and behavior with exact values |
| [references/components.md](references/components.md) | When you choose how to show the content |
| [references/writing.md](references/writing.md) | When you write or shorten any text of the page |
| [references/workflow.md](references/workflow.md) | Before building, testing and publishing |

Icons and drawings belong to **step-figures**. Research projects belong to **step-projects**. If the task needs them, use those agents and do not improvise a drawing or a project panel here.

## Steps

1. **Understand the page.** Read the current page and its data, or the material that you received. Write down who visits it and the one thing they should be able to do. Ask only what you cannot find, and ask it all at once.
2. **Find what is wrong in the content.** Look for repeated entries, missing letters, broken links, old positions and texts that nobody will read. Report them and never fill a gap with an invented fact.
3. **Choose the components** from `references/components.md`. A page is a title, the STEP line, one paragraph and two to four sections. Use a component that already exists before you think of a new one.
4. **Show options when the design is open.** For a new page or a redesign, prepare three options that differ in structure and not only in color, with the real content, in a private preview that can be clicked. Say which one you recommend and why. A small change needs no options.
5. **Build it.** Run `python scripts/new_page.py name "Title"` for a new page. It creates the page, its styles, its script and its data file. Keep all texts in `_data/`, so that the group can edit them without touching the design. Delete the sections that you do not use, together with their styles.
6. **Check it.** Run `python scripts/check_style.py name` and `python scripts/shots.py name --out shots`. Fix every `E`, then open the pictures and compare them with the Research page beside them. The list at the end of `references/style.md` says what to look at.
7. **Show it and wait.** Publishing changes a public website, so ask for a clear yes before every push. Then follow `references/workflow.md`, wait until the change is live and check the real page.
8. **Leave it documented.** Update `README.md` when the way to edit something changes, and `references/decisions.md` when the user takes a new decision about style.

## Rules that are never broken

- The six colors of the STEP line keep their order and their exact values.
- Styles of a page are scoped to the id of that page, for example `#teaching`. The header, the footer and `css/site.css` are shared, and a page never redefines them.
- Text is real text. Words never go inside a picture.
- The page works with a keyboard, on a phone of 390 px, without JavaScript and with reduced motion.
- Files keep CRLF line endings.
- Names, positions, figures, dates and links come from the user, from the repository or from a source that you can cite.

## When you finish

Say in a few lines what changed, what you checked and what you could not check, and list the facts that the user must confirm.

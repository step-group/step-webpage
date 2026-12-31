# Components

Use the content to choose. Class names start with two letters of the page, for example `rs-` in Research, and `st-` in the pages made with `new_page.py`.

| The content is | Component | Where to see it | Size of the content |
|---|---|---|---|
| A sequence that belongs to a choice | Cards with a panel of numbered steps | Positions, Research, page starter | 3 or 4 cards, 2 to 5 steps |
| Stages of one method | Row of stages under two arrows, with a panel | Research | 6 stages, one for each color of the line |
| Parallel areas without order | Columns with a flat icon under a color bar | Positions, page starter | 4 to 6 columns, one sentence each |
| Many entries of the same kind | List with date, text and note, and a button to show all | Research, page starter | first 5 entries visible |
| Many entries with themes or groups | Side list on the left that filters or guides | Publications, People | 4 to 10 groups |
| Figures that grow with time | Large number with small bars | Publications, Home | 3 numbers |
| Different kinds of content together | Tiles on a light band | Home | 6 tiles in 2 rows |
| A call to write to someone | Strip with photo, name and email, closed by the STEP line | Positions | 1 or 2 people |
| An invitation | Tile in `#007a6f` with a drawing in a white circle | Home | one sentence and one link |

## Title block, in every page

```html
<h1>Teaching</h1>
<div class="step-line"></div>
<p class="st-text st-lead">{{ data.intro }}</p>
```

## Cards and panel with steps

The complete code is in `assets/page/`. These are the parts that make it work.

```html
<div class="st-cards"><button type="button" aria-controls="option-0" style="--c:#009386">{% include icons/under.svg %}<span>Name<small>Note</small></span></button></div>
<article class="st-panel" id="option-0" style="--c:#009386;--at:0;--n:3">
  <h3>Name</h3><p>Text</p>
  <ol style="--k:3"><li><div class="st-disc">{% include icons/step-mail.svg %}<b aria-hidden="true">1</b></div><h4>Title</h4><p>Text</p></li></ol>
</article>
```

`--c` is the color, `--at` the position of the card, `--n` the number of cards and `--k` the number of steps. The pointer and the columns are calculated from them.

## Numbers with bars

Copy the block `hm-stats` of `_pages/home.html` with its styles in `css/home.css` and its script in `js/home.js`. The bars take their height from `--h` in percent and their color from the classes `t0` to `t5`, which follow the STEP line from the oldest year to the newest. The count of publications is calculated from `_data/publications.yml`, and citations and countries are typed in `_data/scopus_stats.yml`.

## Link with an arrow

`<a class="st-go" href="{{ root }}/research">See our research projects</a>` closes a section. The text says where it goes, never "click here".

## Icons

Write `{% include icons/defs.svg %}` once at the top of the page, and then `{% include icons/research-co2.svg %}` where the drawing goes. Without the first line the drawings lose their colors. The catalog is in the agent `step-figures`.

## A new component

Create one only when none of these can show the content. Build it with the same bars, tints and letters, show it to the user as an option, and add it to this file when it is approved.

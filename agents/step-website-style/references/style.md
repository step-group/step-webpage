# Style values

## Colors

| Name | Value | Use |
|---|---|---|
| Green | `#00a56a` | 1st color of the STEP line, Home, focus outline |
| Teal | `#009386` | 2nd color, People, 1st highlighted project |
| Cyan | `#0083a0` | 3rd color, Research |
| Blue | `#0073b1` | 4th color, Publications, 2nd highlighted project |
| Deep | `#004a73` | 5th color, Positions, 3rd highlighted project |
| Jade | `#299985` | 6th color, Intranet |
| Navy | `#003c5b` | Titles, large numbers, dark surfaces |
| Ink | `#3b393a` | Text |
| Mute | `#626066` | Notes, dates, labels |
| Link green | `#00665d` | Links with an arrow |
| Button | `#007a6f`, pointed at `#00665d` | Main button, tile that invites to join |
| Link blue | `#00699f` | Links inside a paragraph |
| Wash | `#f1f7f8` | Light bands and the footer |
| Rule | `#e2e6e9` | Thin lines of a list |
| Card border | `#d7e1e6` | Border of a card that is not chosen |

```css
/* STEP line, 8px high */
background: linear-gradient(90deg, #00a56a 0 16.67%, #009386 0 33.33%, #0083a0 0 50%, #0073b1 0 66.67%, #004a73 0 83.33%, #299985 0);
/* Short line of the section titles, 72px by 6px */
background: linear-gradient(90deg, #00a56a 0 25%, #009386 0 50%, #0073b1 0 75%, #003c5b 0);
```

Tints are made with `color-mix(in srgb, var(--c) X%, #fff)`. Panels use 9 %, a card that is pointed at 7 to 8 %, a tile of Home 14 %, a chosen card 22 % and the line between steps 40 %. The amber and sand colors belong only to the drawings. Text over a color of the line is white and bold, and over a tint it is navy or ink.

## Letters

Plus Jakarta Sans everywhere, with Calibri as reserve.

| Element | Size | Weight | Color |
|---|---|---|---|
| Page title, `h1` | 36 px | 400 | ink |
| Title over the photo of Home | 32 to 52 px | 700 | white |
| Section title, `h2` | 21 px, and 28 px on Home | 700 | navy |
| Panel title, `h3` | 20 to 22 px | 700 | navy |
| Step title, `h4` | 16 px | 700 | navy |
| Opening paragraph | 17 to 18 px, line 1.6 | 400 | ink |
| Text | 16 px, line 1.55 | 400 | ink |
| Text of a step | 14.5 px | 400 | ink |
| Notes | 13 to 14 px, never under 12.5 px | 400 | mute |
| Large number | 38 to 46 px, spacing -.03em | 800 | navy |

## Spaces and shapes

- The content is 1200 px wide with 16 px at each side, the same as the header, so the title, the logo and the line start at the same point.
- 28 px above the title, 18 px above and 28 px below the STEP line, 40 px after the opening and 60 px between sections.
- Cards are 18 px apart and the panel starts 34 px below them, with a pointer 14 px high.
- Color bars on top of cards, columns and panels are 8 px high. Corners are square or 4 px, never rounder. There are no shadows, except in the menu of the phone.
- Step circles are 104 px with a border of 4 px, and the number is a solid circle of 36 px over their upper left side.

## Behavior

- A choice is a `button` with `aria-pressed`, the first option is open from the start, and without JavaScript every panel is visible.
- Movement is short, 0.2 s for colors and up to 0.7 s for bars that grow, and it disappears with `prefers-reduced-motion`.
- Under 991 px cards go in one column and steps turn vertical. Under 600 px paragraphs are aligned to the left.
- The header is sticky and 90 px high, so sections use `scroll-margin-top` of about 100 px.

## What to look at in the pictures

1. The title, the logo and the line start at the same vertical line.
2. The STEP line is the first color that you see, and the colors follow its order from left to right.
3. No paragraph ends with one or two words alone in the last line. If it does, change the text and not the spacing.
4. Cards of one row have the same height and their texts have a similar length.
5. Drawings look like one family and nothing is cut at the edges.
6. On the phone nothing goes out of the screen and the order still makes sense.
7. Beside the Research page, it looks like the same website.

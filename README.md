# STEP Research Laboratory

Repository for the STEP Laboratory at the Department of Chemical Engineering and Bioprocesses, Pontificia Universidad Católica de Chile. Led by Dr. Roberto I. Canales and Dr. Nicolás F. Gajardo-Parra.

Two things live here:

| | What it is | Where it runs |
|---|---|---|
| **Public website** | Jekyll site — people, research, publications, positions | [step-group.github.io/step-webpage](https://step-group.github.io/step-webpage/), built by GitHub Pages |
| **Lab platform** | Internal app for inventory, experiments, datasets and publications | `app/` on Netlify, `api/` on Render |

The platform has its own documentation: **[`app/README.md`](app/README.md)** (React frontend) and **[`api/README.md`](api/README.md)** (Express + PostgreSQL backend). The rest of this file is about the website.

## Repository layout

```
_data/          content as YAML — publications, people, news, themes
_pages/         one file per page; permalink is set in the front matter
_layouts/       page skeletons (default, homelay, textlay, publications, team, research)
_includes/      header, footer, icons
_sass/, css/    Bootstrap 3 styles
images/         homepic/ (group photo), teampic/, researchpic/, logopic/
agents/         style guides, drawing kit and scripts
app/, api/      the lab platform — see their own READMEs
```

## Style and agents

The graphic style of the site is written down in [`agents/`](agents/README.md), with three agents that also work as Claude skills. `step-website-style` makes pages, `step-figures` makes icons and schemes, and `step-projects` makes the research projects with their steps. Read them before you change the look of anything.

## Contributing

Group members with write access work on a branch in this repository and open a pull request. Do not commit to `main` directly.

```bash
git clone https://github.com/step-group/step-webpage.git
cd step-webpage
git checkout -b short-descriptive-name
# make your changes
git add .
git commit -m "Describe what changed"
git push -u origin short-descriptive-name
```

Then open a pull request on GitHub for review. Once it is merged, GitHub Pages rebuilds and the change is live in about a minute.

If you do not have write access, fork the repository and open the pull request from your fork instead.

## Editing website content

Almost everything is a YAML file in `_data/`. You rarely need to touch HTML.

### Adding yourself to the People page

1. Add a square photo to `images/teampic/` named `Lastname_Firstname.jpg` (or `.png`). No photo yet? Leave out the `photo` line and your initials appear instead.
2. Open the `_data/` file matching your position — `postdocs.yml`, `grad_students.yml`, or `masters.yml`. The principal investigators are in `pis.yml`.
3. Add an entry:

```yaml
- name: Your Full Name
  photo: Lastname_Firstname.jpg
  info: Ph.D. Student in Chemical Engineering
  email: you@uc.cl
  description: One or two sentences about your background and what you work on.
  linkedin: https://www.linkedin.com/in/your-profile/   # optional
  website: https://your-site.com                        # optional
  twitter: https://x.com/your-handle                    # optional
```

Email and links appear as icons, and long descriptions are shortened behind a "Read more" button. The number of people in each group is counted from these files.

People who leave the group move to `_data/alumni.yml`, which takes `name`, `previous`, and optionally `current` and `link`.

### Profile pages of the investigators and search engines

Each principal investigator has a page, `/roberto-canales` and `/nicolas-gajardo-parra`. Everything on it comes from `_data/pis.yml`, `_data/research.yml` and `_data/publications.yml`, so there is nothing to copy by hand. Add a line `orcid: https://orcid.org/...` in `pis.yml` to show the ORCID.

The `title` and `excerpt` at the top of each file in `_pages/` are what Google shows in its results. Keep the excerpt under 160 characters. `sitemap.xml` lists every page except those with `sitemap: false`.

### Adding a publication

Entries go at the **top** of `_data/publications.yml`, newest first, and `number` counts down to 1 at the bottom. Increment the top number when you add one.

```yaml
- number: 73
  title: "Full title of the paper"
  authors: Surname, A.B.; <b>Gajardo-Parra, N.F.</b>; <b>Canales, R.I.</b>; Other, C.D.
  journal: Journal of Chemical & Engineering Data
  volume: 71
  issue: 6
  pages: 2512-2522
  year: 2026
  url: 'https://doi.org/10.1021/acs.jced.6c00016'
  doi: 'https://doi.org/10.1021/acs.jced.6c00016'
  themes:
    - Deep Eutectic Solvents
    - Thermophysical Properties
```

Conventions that matter:

- **PI names are bolded** with `<b>...</b>`, always as `Gajardo-Parra, N.F.` and `Canales, R.I.`
- **The title links to the DOI** — put `https://doi.org/...` in `url`
- **Every paper carries at least two themes.** Quote any `pages` value that starts with a zero (`pages: '05025007'`), otherwise YAML reads it as an octal number and the article number renders wrong.
- Preprints use `preprint` and `preprint_url` instead of `doi`; a Preprint button appears automatically.

Update the "Last updated" line in `_pages/publications.html` when you do a batch update.

### Publications panel

The number of publications, its yearly bars and the theme counts are computed from `_data/publications.yml`, so they always match the list. Citations and partner countries come from Scopus and live in `_data/scopus_stats.yml`; the comments in that file say where to read each figure. Add a line to `citations_by_year` each January so the new year appears in both charts.

The page's styles are in `css/publications.css` and its behaviour in `js/publications.js`.

### Research themes

The themes beside the list and under each paper filter the list. They are defined in `_data/research_themes.yml`, and a theme name that does not appear there is missing from the side list — silently. The current set:

| Theme | Covers |
|---|---|
| Thermodynamic Modeling | PC-SAFT, ePC-SAFT, COSMO-RS, NRTL, DGT, equations of state, phase-equilibrium modeling |
| Thermophysical Properties | measured density, viscosity, surface and interfacial tension, excess properties, solubility and VLE/LLE data |
| Molecular Simulation | molecular dynamics, Monte Carlo, DFT, docking, force-field work |
| Deep Eutectic Solvents | DES and NADES as the solvent under study |
| Ionic Liquids | ionic liquids and poly(ionic liquid)s |
| Bioseparations | extraction, purification, in-situ product removal, adsorption and supercritical separations |
| Biocatalysis | enzymes, proteins, fermentation, enzyme kinetics and stability |
| Process Simulation | Aspen Plus, process design, techno-economics, reactor engineering |
| Catalysis | heterogeneous and electrochemical catalysts, hydrogenation, hydrodeoxygenation |

To add a theme, append a `name` to `_data/research_themes.yml` (the publications page no longer uses `color` and `darker_color`).

### News

`_data/news.yml`, newest first. Markdown links work inside `headline`. The `type` is one of the names in `_data/news_page.yml` (Defenses, Conferences, Recognitions, Visits, New members), which also holds the opening text, the drawings and the colors of the News page.

```yaml
- date: September 2026
  type: Defenses
  headline: Congrats to X for their Ph.D. defense!
```

The home page shows the most recent items; `/news` shows all of them by year, with a side list that filters them by type.

### Positions page

The texts, steps, links and admission months are in `_data/positions.yml`. The icons are SVG files in `_includes/icons/`, and the contacts come from `_data/pis.yml`.

### Research page and Home

The Research texts, stages, current projects and finished projects are in `_data/research.yml`. The drawings are `_includes/icons/research-*.svg`. The line `highlighted` chooses the three projects shown as cards on Research and Home, and their order. The other current projects appear in a short list. `agents/step-projects/scripts/project.py` adds, rotates and closes projects.

The Home texts are in `_data/home.yml`. Its stages and projects come from `_data/research.yml`, its numbers from `_data/publications.yml` and `_data/scopus_stats.yml`, and its news from `_data/news.yml` (newest first, the first one fills the news tile). The group photo is `images/homepic/group.jpg`. The header and footer of every page are `_includes/header.html` and `_includes/footer.html`, styled in `css/site.css`.

## Previewing locally

Needed for anything beyond a content edit — layout, CSS, or navigation changes.

Install Ruby and Jekyll following the [official guide](https://jekyllrb.com/docs/installation/), then:

```bash
gem install bundler jekyll
jekyll serve
```

The site config points `url` and `baseurl` at the production address, so links break in a local preview. Create a `_config.dev.yml` (already git-ignored) with:

```yaml
url: ""
baseurl: ""
```

and serve with both configs:

```bash
jekyll serve --config _config.yml,_config.dev.yml
```

The site is then at `http://localhost:4000`.

## Deployment

| Part | Trigger | Config |
|---|---|---|
| Website | push to `main` | GitHub Pages, ~1 minute |
| `app/` | push to `main` | `netlify.toml` |
| `api/` | push to `main` | `render.yaml` (runs migrations and seeds, then starts) |

## Credits

The site was built with [Jekyll](https://jekyllrb.com). The template comes from the [Coley Research Group](https://coley.mit.edu) at MIT, which in turn adapted it from the [Allan Lab](https://www.allanlab.org/aboutwebsite.html) at Leiden University.

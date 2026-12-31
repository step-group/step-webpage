# How a page is built, checked and published

## Where things are

```
_pages/name.html      structure of the page, with permalink /name
css/name.css          styles, all of them scoped to #name
js/name.js            behavior, plain JavaScript without libraries
_data/name.yml        texts, links and colors that the group can edit
_includes/            header, footer and icons
css/site.css          styles of the header and the footer, shared by all pages
agents/               these agents, which are not part of the published site
```

The site is Jekyll on GitHub Pages, at https://step-group.github.io/step-webpage/. It lives in a subfolder, so every address starts with `{{ root }}`, defined at the top of each page. To add the page to the menu, write one more entry in the list of `_includes/header.html` and see that the menu still fits between 992 and 1200 px.

## Preparing the computer

1. Install Ruby and then run `bundle install` inside `agents/step-website-style/assets/`, where the `Gemfile` asks for the same version that GitHub uses. In Windows, use the RubyInstaller with DevKit.
2. Run `pip install playwright`. The scripts use the Chrome or Edge of the computer.

If Jekyll cannot be installed, check the styles with `check_style.py`, show the page to the user as a private preview, and say clearly that it was not built.

## Building and checking

```
git checkout -b short-name
python agents/step-website-style/scripts/new_page.py teaching "Teaching"
python agents/step-website-style/scripts/check_style.py teaching
python agents/step-website-style/scripts/shots.py teaching --out shots
python agents/step-website-style/scripts/shots.py --all --out shots-after --compare shots-before
```

The last line shows whether a change in a shared file altered other pages. Run it before and after touching `site.css`, `main.scss`, the header or the footer. The pictures are for you and are not committed.

Files use CRLF line endings. A script that rewrites a file must write `\r\n`, or the change will show the whole file as new.

## Publishing

1. Show the result and ask for permission. A previous yes was for the previous change.
2. Commit with a short message such as `feat(site): teaching page`, and push the branch or `main`, as the user decides. `CONTRIBUTING` rules are in `README.md`.
3. GitHub Pages needs one or two minutes. Look for something that only the new version has, such as the name of the new style file, because the old page answers in the meantime.
4. Open the real page, check the letters, the drawings, the pictures and the links, and tell the user to reload with Ctrl+F5.

A push also rebuilds the intranet, which lives in `app/` and `api/`. Do not touch those folders for a change of the website.

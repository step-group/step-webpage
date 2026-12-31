#!/usr/bin/env python3
"""Creates a page of the STEP website that already has the style.   python new_page.py teaching "Teaching"

Writes _pages/<name>.html, css/<name>.css, js/<name>.js and _data/<name>.yml. It never overwrites a file.
Run it inside the repository, or use --site.
"""
import argparse
import pathlib
import re
import sys

ASSETS = pathlib.Path(__file__).resolve().parent.parent / "assets" / "page"

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument("name", help="lowercase letters and hyphens, it becomes the address /name")
a.add_argument("title")
a.add_argument("--site", default=".")
o = a.parse_args()
if not re.fullmatch(r"[a-z][a-z-]{1,24}", o.name):
    sys.exit("the name must have only lowercase letters and hyphens")
site = next((p for p in (pathlib.Path(o.site).resolve(), *pathlib.Path(o.site).resolve().parents) if (p / "_config.yml").exists()), None)
if not site:
    sys.exit("the website was not found, run this inside step-webpage or use --site")
targets = {"page.html": site / "_pages" / f"{o.name}.html", "page.css": site / "css" / f"{o.name}.css", "page.js": site / "js" / f"{o.name}.js", "page.yml": site / "_data" / f"{o.name.replace('-', '_')}.yml"}
for t in targets.values():
    if t.exists():
        sys.exit(f"{t} already exists, nothing was written")
for source, target in targets.items():
    s = (ASSETS / source).read_text(encoding="utf8").replace("PAGE_DATA", o.name.replace("-", "_")).replace("PAGE_NAME", o.name).replace("PAGE_TITLE", o.title)
    target.write_bytes(s.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf8"))     # the repository uses CRLF
    print("created", target.relative_to(site))
print(f'Next, fill in the data file, delete the sections you do not need, and add "{o.title},/{o.name},#color" to the menu in _includes/header.html if it goes there')

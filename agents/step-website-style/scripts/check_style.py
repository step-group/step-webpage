#!/usr/bin/env python3
"""Checks the pages of the STEP website against the style.   python check_style.py [name ...]

Without names it checks every page. E lines must be fixed, W lines must be looked at.
"""
import pathlib
import re
import sys

here = pathlib.Path.cwd().resolve()
site = next((p for p in (here, *here.parents, *pathlib.Path(__file__).resolve().parents) if (p / "_config.yml").exists()), None)
if not site:
    sys.exit("run this inside step-webpage")
PALETTE = {c.lower() for c in """#00a56a #009386 #0083a0 #0073b1 #004a73 #299985 #003c5b #3b393a #626066 #00665d #007a6f #00699f #007065 #008a5a #007f9b
#ffffff #f1f7f8 #f1f6f8 #e3f1f2 #e2e6e9 #edf1f4 #d7e1e6 #c9d8de #cfd9de #b9c4cb #a9b7bf #00324d #dbe6ea #fafcfc #dff0ec""".split()}
full = lambda h: h.lower() if len(h) == 7 else "#" + "".join(c * 2 for c in h[1:].lower())
bad = 0


def say(kind, name, text):
    global bad
    bad += kind == "E"
    print(f"{kind} {name}  {text}")


def check(name):
    page, css, js = site / "_pages" / f"{name}.html", site / "css" / f"{name}.css", site / "js" / f"{name}.js"
    if not page.exists():
        return say("E", name, "there is no _pages file with that name")
    for f in (page, css, js):
        if f.exists():
            b = f.read_bytes()
            if b.count(b"\n") != b.count(b"\r\n"):
                say("E", f.name, "has LF line endings, the repository uses CRLF")
    h = page.read_text(encoding="utf8")
    if "layout: person" in h:            # its content and styles are in _layouts/person.html and css/person.css
        return
    body = h.split("---", 2)[-1]
    if name != "home":
        if "step-line" not in body:
            say("E", page.name, "the STEP line under the title is missing")
        if len(re.findall(r"<h1\b", body)) != 1:
            say("E", page.name, "it needs exactly one h1")
    if re.search(r"<style\b", body):
        say("E", page.name, "styles go in css/, not in the page")
    if re.search(r'<img(?![^>]*\balt=)', body):
        say("E", page.name, "a picture has no alt text")
    if re.search(r"\sstyle=\"(?!--)[^\"]", body):
        say("W", page.name, "inline style found, only variables such as --c belong there")
    if re.search(r"(?:src|href)=\"/(?!/)", body):
        say("E", page.name, "a link starts with /, use {{ root }} because the site lives in a subfolder")
    if not css.exists():
        return say("E", name, f"css/{name}.css is missing")
    c = re.sub(r"/\*.*?\*/", "", css.read_text(encoding="utf8"), flags=re.S)
    for x in sorted({full(x) for x in re.findall(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b", c)} - PALETTE):
        say("W", css.name, f"{x} is not a colour of the style")
    prefix = {m[1] for m in re.finditer(r"\.([a-z]{2,3})-", c)}
    for sel in re.findall(r"(?m)^\s*([^@{}/]+)\{", c):
        for one in sel.split(","):
            one = one.strip()
            if one and not one.startswith(("#", ".", "from", "to")) and not re.match(r"[\d.]+%", one):
                say("E", css.name, f"the selector {one} would change every page, scope it")
    if "Plus Jakarta Sans" not in c:
        say("E", css.name, "the font Plus Jakarta Sans is not set")
    for need, why in (("prefers-reduced-motion", "respect people who turn motion off"), ("focus-visible", "show where the keyboard is")):
        if need not in c:
            say("E", css.name, f"{need} is missing, {why}")
    if not re.search(r"max-width: *\d+px", c):
        say("E", css.name, "there are no rules for small screens")
    small = [x for x in re.findall(r"font-size: *([\d.]+)px", c) if float(x) < 12.5]
    if small:
        say("W", css.name, f"letters of {', '.join(small)} px are too small")


names = sys.argv[1:] or sorted(p.stem for p in (site / "_pages").glob("*.html"))
for i in names:
    check(i)
print(f"{len(names)} pages checked, {bad} errors")
sys.exit(1 if bad else 0)

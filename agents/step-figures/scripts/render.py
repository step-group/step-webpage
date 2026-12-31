#!/usr/bin/env python3
"""Turns STEP drawings into files for slides, posters and documents.

    python render.py export  co2 aro my.svg --out exports        SVG, PNG and PDF of each drawing
    python render.py export  area-exp --color "#0073b1"          flat icons take the colour you give
    python render.py sheet   my.svg --out review.png             the drawing at three sizes beside the library
    python render.py catalog --out catalog.png                   every drawing of the library with its name

A name without .svg is looked up in library/. Needs Python 3.9 or later and `pip install playwright`.
It uses the Chrome or Edge of the computer, so no other browser has to be downloaded.
"""
import argparse
import contextlib
import html
import base64
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LIBRARY = ROOT / "library"
FONT = ROOT / "assets" / "fonts" / "plus-jakarta-sans-latin-wght-normal.woff2"
LINE = "linear-gradient(90deg,#00a56a 0 16.67%,#009386 0 33.33%,#0083a0 0 50%,#0073b1 0 66.67%,#004a73 0 83.33%,#299985 0)"


def defs():
    return (LIBRARY / "defs.svg").read_text(encoding="utf8").strip()


def find(name):
    """Path of a drawing, given as a file or as a library name (co2, step-mail, research-co2)."""
    p = pathlib.Path(name)
    if p.suffix == ".svg" and p.exists():
        return p
    for q in (LIBRARY / f"{name}.svg", LIBRARY / f"research-{name}.svg", LIBRARY / f"step-{name}.svg", LIBRARY / f"area-{name}.svg"):
        if q.exists():
            return q
    sys.exit(f"There is no drawing called {name}. The names are in library/ and in references/catalog.md")


def read(name):
    return find(name).read_text(encoding="utf8").strip()


def standalone(source, color="#003c5b", px=1200):
    """Complete SVG file with the gradients that the drawing uses, ready for PowerPoint, Illustrator or Inkscape."""
    size = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', source)
    w, h = float(size[1]), float(size[2])
    ids = set(re.findall(r"url\(#(\w+)\)", source))
    blocks = {re.search(r'id="(\w+)"', b)[1]: b for b in re.findall(r"<(?:linearGradient|radialGradient|clipPath|marker)\b.*?</(?:linearGradient|radialGradient|clipPath|marker)>", defs(), re.S)}
    missing = ids - set(blocks)
    if missing:
        raise ValueError(f"unknown fills {sorted(missing)}")
    inner = re.search(r"<svg[^>]*>(.*)</svg>", source, re.S)[1]
    head = re.search(r"<svg([^>]*)>", source)[1]
    if "currentColor" in source:
        inner = inner.replace("currentColor", color)
        attrs = 'fill="none" stroke="%s" stroke-width="%s"' % (color, re.search(r'stroke-width="([^"]+)"', head)[1])
    else:
        attrs = 'fill="none"'
    used = "".join(blocks[i] for i in sorted(ids))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" width="{px}" height="{px * h / w:g}" {attrs} '
            f'stroke-linecap="round" stroke-linejoin="round">{f"<defs>{used}</defs>" if used else ""}{inner}</svg>')


def font_css():
    data = base64.b64encode(FONT.read_bytes()).decode()
    return f'@font-face{{font-family:"Plus Jakarta Sans";src:url(data:font/woff2;base64,{data}) format("woff2");font-weight:200 800}}'


@contextlib.contextmanager
def browser():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit("Playwright is missing. Install it with  pip install playwright")
    with sync_playwright() as p:
        options = [{}, {"channel": "chrome"}, {"channel": "msedge"}]
        options += [{"executable_path": str(e)} for e in pathlib.Path("/opt/pw-browsers").glob("chromium-*/chrome-linux*/chrome")]
        b = None
        for o in options:
            try:
                b = p.chromium.launch(**o)
                break
            except Exception:
                continue
        if b is None:
            sys.exit("No browser was found. Install Chrome or Edge, or run  playwright install chromium")
        try:
            yield b
        finally:
            b.close()


def screenshot(page_html, out, width, scale=2, selector="body", transparent=False):
    with browser() as b:
        p = b.new_page(viewport={"width": width, "height": 800}, device_scale_factor=scale, reduced_motion="reduce")
        p.set_content(page_html)
        p.evaluate("document.fonts.ready")
        p.locator(selector).screenshot(path=str(out), omit_background=transparent)
    print("saved", out)


def export(names, out, color, px):
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    with browser() as b:
        for name in names:
            path = find(name)
            s = standalone(path.read_text(encoding="utf8"), color)
            (out / f"{path.stem}.svg").write_text(s, encoding="utf8")
            p = b.new_page(viewport={"width": 600, "height": 600}, device_scale_factor=px / 600)
            p.set_content(f'<style>body{{margin:0}}svg{{display:block;width:600px;height:auto}}</style>{s}')
            p.locator("svg").screenshot(path=str(out / f"{path.stem}.png"), omit_background=True)
            box = p.locator("svg").bounding_box()
            p.pdf(path=str(out / f"{path.stem}.pdf"), width="600px", height=f'{box["height"] + 1}px', print_background=True, page_ranges="1")
            p.close()
            print("saved", out / f"{path.stem}.svg", "with .png and .pdf")


STYLE = '''body{margin:0;padding:28px;width:max-content;font:15px/1.35 "Plus Jakarta Sans",Calibri,sans-serif;color:#3b393a;background:#fff}
.ill{fill:none;stroke-linecap:round;stroke-linejoin:round;display:block}h1{margin:0;font-size:30px;font-weight:400}h2{margin:22px 0 10px;font-size:17px;color:#003c5b}
.line{height:8px;margin:12px 0 20px;background:%s}.row{display:flex;gap:18px;align-items:flex-end;margin-bottom:18px}''' % LINE


def sheet(names, out):
    """Review sheet. The new drawing must look like a sibling of the ones in the second row."""
    body = defs()
    for name in names:
        s = read(name)
        at = lambda px, bg="#fff", border="#fff": f'<div style="padding:12px;background:{bg};border:4px solid {border};border-radius:{"50%" if border != "#fff" else "0"}"><div style="width:{px}px;height:{px}px;color:#0073b1">{s}</div></div>'
        body += f'<h2>{html.escape(find(name).stem)} at 480, 118 and 66 px, on white, on a tinted card and in a step circle</h2><div class="row">{at(480)}{at(118)}{at(118, "#d5e9f3")}{at(66, "#fff", "#009386")}</div>'
    body += "<h2>Library, for comparison</h2><div class='row'>" + "".join(f'<div style="width:150px">{read(i)}</div>' for i in ("co2", "aro", "bio", "sep", "sim", "proto")) + "</div>"
    screenshot(f"<style>{font_css()}{STYLE}</style>{body}", out, 1100, 1.5)


GROUPS = [("Research stages and projects", "research-*.svg", 150), ("Profiles", None, 150), ("Steps", "step-*.svg", 104), ("Flat icons for areas", "area-*.svg", 96), ("Links", "link-*.svg", 48)]


def groups():
    known = set()
    for title, pattern, size in GROUPS:
        files = sorted(LIBRARY.glob(pattern)) if pattern else [LIBRARY / f"{i}.svg" for i in ("under", "inter", "grad", "post")]
        files = [f for f in files if f.exists()]
        known |= set(files)
        yield title, files, size
    rest = [f for f in sorted(LIBRARY.glob("*.svg")) if f not in known and f.stem != "defs"]
    if rest:
        yield "Others", rest, 150


def catalog(out):
    body = f'{defs()}<div style="width:1120px"><h1>STEP drawings</h1><div class="line"></div>'
    for title, files, size in groups():
        body += f'<h2>{title}</h2><div style="display:flex;flex-wrap:wrap;gap:18px 14px">' + "".join(
            f'<div style="width:{max(size, 104)}px;text-align:center;font-size:13px"><div style="width:{size}px;margin:0 auto 4px;color:#0073b1;fill:#003c5b">{f.read_text(encoding="utf8")}</div>{f.stem}</div>' for f in files) + "</div>"
    screenshot(f"<style>{font_css()}{STYLE}</style>{body}</div>", out, 1200, 1.5)


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = a.add_subparsers(dest="do", required=True)
    e = s.add_parser("export"); e.add_argument("names", nargs="+"); e.add_argument("--out", default="exports"); e.add_argument("--color", default="#003c5b"); e.add_argument("--px", type=int, default=1200)
    r = s.add_parser("sheet"); r.add_argument("names", nargs="+"); r.add_argument("--out", default="review.png")
    c = s.add_parser("catalog"); c.add_argument("--out", default="catalog.png")
    o = a.parse_args()
    if o.do == "export":
        export(o.names, o.out, o.color, o.px)
    elif o.do == "sheet":
        sheet(o.names, o.out)
    else:
        catalog(o.out)

#!/usr/bin/env python3
"""Checks that a drawing follows the STEP rules.   python check_icon.py my.svg [more.svg]

E lines must be fixed. W lines must be looked at. The palette is read from the library itself.
"""
import pathlib
import re
import sys

LIBRARY = pathlib.Path(__file__).resolve().parent.parent / "library"
HEX = re.compile(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b")


def full(h):
    h = h.lower()
    return h if len(h) == 7 else "#" + "".join(c * 2 for c in h[1:])


def palette():
    return {full(h) for f in LIBRARY.glob("*.svg") for h in HEX.findall(f.read_text(encoding="utf8"))}


def nearest(h, colours):
    rgb = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    return min(colours, key=lambda c: sum((a - b) ** 2 for a, b in zip(rgb(h), rgb(c))))


def check(path):
    s = pathlib.Path(path).read_text(encoding="utf8").strip()
    out = []
    E = lambda t: out.append("E " + t)
    W = lambda t: out.append("W " + t)
    flat = "currentColor" in s
    box = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', s)
    if not box or not s.startswith("<svg"):
        return ["E it must be one <svg> with a viewBox that starts at 0 0"]
    size = float(box[1])
    if box[1] != box[2] or size not in (72, 120):
        E(f"canvas is {box[1]} x {box[2]}, use 120 x 120 for objects and 72 x 72 for step and flat icons")
    if 'aria-hidden="true"' not in s:
        E('aria-hidden="true" is missing in the <svg>')
    if not flat and 'class="ill"' not in s:
        E('class="ill" is missing in the <svg>')
    for tag, why in (("text", "words belong to the page or slide, never inside the drawing"), ("image", "no pictures inside"), ("filter", "no filters or blurs"), ("style", "no style blocks"), ("defs", "shared fills live in defs.svg"), ("script", "no scripts")):
        if re.search(rf"<{tag}\b", s):
            E(f"<{tag}> found, {why}")
    if re.search(r'\sid="', s):
        E("an id was found, several drawings share one page and ids would collide")
    known = set(re.findall(r'id="(\w+)"', (LIBRARY / "defs.svg").read_text(encoding="utf8")))
    for u in sorted(set(re.findall(r"url\(#(\w+)\)", s)) - known):
        E(f"fill {u} is not in defs.svg")
    colours = palette()
    for h in sorted({full(h) for h in HEX.findall(s)} - colours):
        E(f"{h} is outside the palette, the nearest is {nearest(h, colours)}")
    for w in sorted({float(w) for w in re.findall(r'stroke-width="([\d.]+)"', s)}):
        if not flat and w > 13:
            W(f"line of {w:g}, thicker than anything in the library")
    if flat:
        if "url(#" in s:
            E("flat icons use only currentColor and white")
        if size == 72 and 'stroke-width="2.6"' not in s:
            W("flat icons use a line of 2.6")
    else:
        if size == 120 and "#dfe8ec" not in s:
            W("no shadow on the floor, objects need one and sheets of paper do not")
        if s.count("#24485b") < 2:
            W("almost no outlines, contours use 1.4 and details .9 in #24485b")
        shapes = len(re.findall(r"<(path|circle|rect|ellipse)\b", s))
        if shapes > 75:
            W(f"{shapes} shapes, the library stays under 75, so simplify")
        if len(set(re.findall(r"url\(#(g\w+)\)", s))) > 6:
            W("more than six materials, choose fewer")
    if len(s) > 6000:
        W(f"{len(s)} characters, the library stays under 6000")
    return out


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        sys.exit(__doc__)
    bad = False
    for f in sys.argv[1:]:
        r = check(f)
        bad |= any(x[0] == "E" for x in r)
        print(f"{f}  {'ok' if not r else ''}")
        for x in r:
            print("  ", x)
    sys.exit(1 if bad else 0)

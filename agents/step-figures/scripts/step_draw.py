"""Drawing kit of the STEP illustrations.

Every function returns a piece of SVG for a 120 x 120 canvas. Join the pieces from back to front
and save them with `save`. Fills such as "url(#gTeal)" live in library/defs.svg.

    from step_draw import *
    body = shadow(60, 110, 30) + flask(60, 10, liquid="gBlue") + ball(50, 80, 4, "sSand")
    save("my-flask", body)
"""
import math
import pathlib

LIBRARY = pathlib.Path(__file__).resolve().parent.parent / "library"

# Outlines. L is for the contour of an object, F for its inner details
INK = "#24485b"
L = f'stroke="{INK}" stroke-width="1.4"'
F = f'stroke="{INK}" stroke-width=".9"'
PIPE = 'stroke="#5e7785" stroke-width="3"'      # pipes and shafts
FLOW = 'stroke="#0073b1" stroke-width="2"'      # process streams


def n(v):
    """Number without useless decimals."""
    return f"{round(v, 2):g}"


def group(body, x=0, y=0, k=1, turn=0, flip=False):
    """Moves, turns and scales a piece. flip=True mirrors it from left to right."""
    size = f"{n(-k)} {n(k)}" if flip else n(k)
    return f'<g transform="translate({n(x)} {n(y)}) rotate({n(turn)}) scale({size})">{body}</g>'


# ---------- molecules ----------
def ball(x, y, r, fill="sTeal"):
    """Atom or particle. Fills are sNavy, sTeal, sSand and sWhite."""
    return f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="url(#{fill})"/>'


def bond(x1, y1, x2, y2, w=3):
    d = f"M{n(x1)} {n(y1)}L{n(x2)} {n(y2)}"
    return (f'<path d="{d}" stroke="#8fa3af" stroke-width="{n(w)}"/>'
            f'<path d="{d}" stroke="#dfe8ed" stroke-width="{n(w * .35)}"/>')


def molecule(atoms, bonds, x=0, y=0, k=1, turn=0):
    """atoms = [(x, y, r, fill)], bonds = [(i, j)]. Bonds are drawn behind the atoms."""
    body = "".join(bond(*atoms[i][:2], *atoms[j][:2]) for i, j in bonds)
    return group(body + "".join(ball(*a) for a in atoms), x, y, k, turn)


def water(x, y, k=1, turn=0):
    return molecule([(-7, 6, 3.6, "sWhite"), (7, 6, 3.6, "sWhite"), (0, 0, 6, "sNavy")], [(2, 0), (2, 1)], x, y, k, turn)


def co2(x, y, k=1, turn=0):
    return group(bond(-9, 0, 9, 0) + ball(-9, 0, 4.2, "sSand") + ball(9, 0, 4.2, "sSand") + ball(0, 0, 5, "sNavy"), x, y, k, turn)


def chain(x, y, k=1, turn=0):
    """Generic organic molecule, used for solvents and solutes."""
    return molecule([(-14, 3, 5.5, "sSand"), (-4, -4, 6, "sTeal"), (6, 3, 6, "sTeal"), (16, -4, 5.5, "sSand"), (-5, -14, 3.8, "sWhite")],
                    [(0, 1), (1, 2), (2, 3), (1, 4)], x, y, k, turn)


def ring(x, y, k=1, turn=0, fill="sTeal", tips=((0, "sSand"), (3, "sSand"))):
    """Six-membered ring with substituents. tips = [(position, fill)]. For aromas and phenolic compounds."""
    pt = [(10 * math.cos(math.radians(60 * i - 90)), 10 * math.sin(math.radians(60 * i - 90))) for i in range(6)]
    body = "".join(bond(*pt[i], *pt[(i + 1) % 6]) for i in range(6))
    body += "".join(bond(*pt[i], pt[i][0] * 1.9, pt[i][1] * 1.9) for i, _ in tips)
    body += "".join(ball(px, py, 4.4, fill) for px, py in pt)
    body += "".join(ball(pt[i][0] * 1.9, pt[i][1] * 1.9, 3.8, f) for i, f in tips)
    return group(body, x, y, k, turn)


def helix(x, y, turns, dark="#009386", light="#bfe6df"):
    """Protein helix, 20 wide and 9 high for each turn."""
    out = ""
    for i in range(turns):
        out += (f'<path d="M{n(x)} {n(y + i * 9)}c4 5 16 6 20 1l0 5c-4 5-16 4-20-1z" fill="{light}" {F}/>'
                f'<path d="M{n(x + 20)} {n(y + i * 9 + 1)}c-3 5-14 6-20 8l0 5c6-2 17-3 20-8z" fill="{dark}" {F}/>')
    return out


# ---------- general pieces ----------
def shadow(x, y, w):
    """Shadow on the floor. Draw it first, about 2 units below the object."""
    return f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(w)}" ry="3" fill="#dfe8ec"/>'


def shine(d, w=2.5, opacity=.8):
    """White reflection on glass, always on the left side."""
    return f'<path d="{d}" stroke="#fff" stroke-width="{n(w)}" opacity="{n(opacity)}"/>'


def page(x, y, w, h):
    """Sheet of paper with a folded corner."""
    return (f'<path d="M{n(x)} {n(y)}h{n(w - 12)}l12 12v{n(h - 12)}h{n(-w)}z" fill="url(#gPage)" {L}/>'
            f'<path d="M{n(x + w - 12)} {n(y)}v12h12" fill="#d5e3ea" {L}/>')


def lines(x, y, w, count, gap=5):
    """Lines of text without words. The last one is shorter."""
    return "".join(f'<path d="M{n(x)} {n(y + i * gap)}h{n(w * .62 if i == count - 1 else w)}" stroke="#a9bcc7" stroke-width="1.6"/>' for i in range(count))


def arrow(d):
    """Stream with an arrowhead at the end of the path d."""
    return f'<path d="{d}" {FLOW} marker-end="url(#mA)"/>'


def pipe(d, w=3):
    return f'<path d="{d}" stroke="#5e7785" stroke-width="{n(w)}"/>'


def leaf(x, y, k=1, turn=0, flip=False):
    """Leaf that grows up and to the right from (x, y), or to the left with flip=True."""
    return group(f'<path d="M0 0C-5-20 5-34 34-37C36-14 22 2 0 0Z" fill="url(#gTeal)" {L}/><path d="M-3 7C3-8 13-20 26-29M7-11l-2-10M14-19v-8M9-12l12 2" {F}/>', x, y, k, turn, flip)


# ---------- equipment ----------
def vessel(x, y, w, h, layers=(), r=10):
    """Glass vessel with a flat top. (x, y) is its top left corner.
    layers = [(height, fill, surface colour)] from the top down. The rest stays empty."""
    b = y + h
    shape = lambda t: f"M{n(x)} {n(t)}h{n(w)}V{n(b - r)}a{r} {r} 0 0 1-{r} {r}H{n(x + r)}a{r} {r} 0 0 1-{r}-{r}z"
    out = f'<path d="{shape(y)}" fill="url(#gGlass)"/>'
    t = b - sum(a[0] for a in layers)
    tops = ""
    for i, (hh, fill, top) in enumerate(layers):
        d = shape(t) if i == len(layers) - 1 else f"M{n(x)} {n(t)}h{n(w)}v{n(hh)}H{n(x)}z"
        out += f'<path d="{d}" fill="url(#{fill})"/>'
        tops += f'<ellipse cx="{n(x + w / 2)}" cy="{n(t)}" rx="{n(w / 2)}" ry="3" fill="{top}"/>'
        t += hh
    return out + tops + f'<path d="M{n(x)} {n(y)}V{n(b - r)}a{r} {r} 0 0 0 {r} {r}h{n(w - 2 * r)}a{r} {r} 0 0 0 {r}-{r}V{n(y)}" {L}/>'


def lid(x, y, w, motor=True):
    """Steel lid 9 high for a vessel of width w - 10, with an optional motor."""
    c = x + w / 2
    m = f'<rect x="{n(c - 10)}" y="{n(y - 14)}" width="20" height="13" rx="2" fill="url(#gNavy)" {L}/>' if motor else ""
    return m + f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="9" rx="2" fill="url(#gSteel)" {L}/>'


def stirrer(x, y1, y2):
    """Shaft from y1 to y2 with a propeller."""
    return (f'<path d="M{n(x)} {n(y1)}V{n(y2)}" {PIPE}/>'
            f'<path d="M{n(x)} {n(y2)}c-7-7-15-5-16 0s9 6 16 0c7 6 15 5 16 0s-9-7-16 0z" fill="url(#gSteel)" {F}/>')


def column(x, y, w, h, bed=None, trays=0, fill="gGlass"):
    """Vertical column with round ends. bed = (from, to, fill) draws a packed bed, trays draws plates."""
    r = min(12, w / 2)
    out = f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{n(r)}" fill="url(#{fill})" {L}/>'
    if bed:
        a, b, f = bed
        out += f'<path d="M{n(x + 1)} {n(a)}h{n(w - 2)}V{n(b)}H{n(x + 1)}z" fill="url(#{f})"/>'
        z = ""
        t = a
        while t + 10 <= b:
            z += f"M{n(x + 1)} {n(t)}l{n(w - 2)} 10M{n(x + w - 1)} {n(t)}l{n(2 - w)} 10"
            t += 10
        out += f'<path d="{z}" stroke="#fff" stroke-width="1.1" opacity=".85"/><rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{n(r)}" {L}/>'
    if trays:
        g = (h - 2 * r) / (trays - 1) if trays > 1 else 0
        out += f'<path d="{"".join(f"M{n(x)} {n(y + r + i * g)}h{n(w)}" for i in range(trays))}" {F}/>'
    return out


def cylinder(x, y, w, h):
    """Gas cylinder or storage tank in navy."""
    return (f'<path d="M{n(x)} {n(y + 7)}a{n(w / 2)} 7 0 0 1 {n(w)} 0v{n(h - 11)}a4 4 0 0 1-4 4H{n(x + 4)}a4 4 0 0 1-4-4z" fill="url(#gNavy)" {L}/>'
            f'<path d="M{n(x + 5)} {n(y + 11)}v{n(h - 21)}" stroke="#8fbdd6" stroke-width="2"/>')


def flask(x, y, liquid="gBlue"):
    """Round flask 98 high, centred at x, with its mouth at y."""
    out = ('<path d="M-12 0h24v28c20 7 30 22 30 38 0 18-14 32-42 32S-42 84-42 66c0-16 10-31 30-38z" fill="url(#gGlass)"/>'
           f'<path d="M-40.500 56h81c5 24-9 42-40.500 42S-45.500 80-40.500 56z" fill="url(#{liquid})" opacity=".75"/>'
           f'<path d="M-12 0v28c-20 7-30 22-30 38 0 18 14 32 42 32s42-14 42-32c0-16-10-31-30-38V0" {L}/>'
           f'<rect x="-16" y="-4" width="32" height="6" rx="3" fill="url(#gSteel)" {L}/>')
    return group(out, x, y) + shine(f"M{n(x - 33)} {n(y + 52)}c3-8 9-14 18-18", 3, .9)


def gauge(x, y, r=8):
    return (f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="url(#gPage)" {L}/>'
            f'<path d="M{n(x)} {n(y)}l{n(r * .5)}-{n(r * .5)}M{n(x - r * .7)} {n(y + r * .3)}a{n(r * .8)} {n(r * .8)} 0 0 1 {n(r * 1.4)} 0" {F}/>')


def exchanger(x, y, r=6.5, fill="gBlue"):
    """Condenser with gBlue or reboiler with gSand, as in a flowsheet."""
    return f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="url(#{fill})" {F}/>'


# ---------- saving ----------
def svg(body, size=120):
    return f'<svg class="ill" viewBox="0 0 {size} {size}" aria-hidden="true">{body}</svg>'


def save(name, body, folder=".", size=120):
    path = pathlib.Path(folder) / f"{name}.svg"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(svg(body, size) + "\n", encoding="utf8")
    print("saved", path)
    return path

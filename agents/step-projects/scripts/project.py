#!/usr/bin/env python3
"""Research projects of the STEP website and their figure.

    python project.py check   my.yml                         checks texts, drawings and stages
    python project.py figure  my.yml --out figures           HTML, PNG, PDF and editable PowerPoint
    python project.py figure  my.yml --cards 1               the same with the three cards, the new one in place 1
    python project.py figure  co2                            figure of a project that is already on the website
    python project.py list                                   projects, and which ones are highlighted
    python project.py add     my.yml                         adds it to _data/research.yml as a current project
                                                             (id, short, title, grant, period, member and role are enough for the list)
    python project.py highlight co2 flavo bio                chooses the three highlighted projects and their order
    python project.py close   co2 --role "Principal Investigator"     moves it to the finished projects

Needs the folder step-figures beside this one, and `pip install pyyaml playwright python-pptx`.
The website file is found by itself inside the repository. Elsewhere, give it with --site path/to/step-webpage.
"""
import argparse
import html
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent


def find_figures():
    for base in (ROOT.parent, *ROOT.parents):
        for p in (base / "step-figures", base / "agents" / "step-figures"):
            if (p / "scripts" / "render.py").exists():
                return p
    sys.exit("The folder step-figures was not found. Install that skill too, or put it beside step-projects.")


FIGURES = find_figures()
sys.path.insert(0, str(FIGURES / "scripts"))
import render  # noqa: E402

try:
    import yaml
except ImportError:
    sys.exit("PyYAML is missing. Install it with  pip install pyyaml")

STAGES = ["mol", "prop", "eq", "sep", "sim", "lca"]
COLORS = ["#009386", "#0073b1", "#004a73"]
LISTED = ["id", "short", "title", "grant", "period"]      # enough for the list "Current projects", plus investigator or member and role
FIELDS = ["id", "short", "title", "icon", "stages", "grant", "period", "investigator", "collaborators", "text", "steps"]
plain = lambda s: html.unescape(re.sub(r"<[^>]+>", "", str(s)))


# ---------- website file ----------
class Site:
    def __init__(self, folder=None):
        options = [pathlib.Path(folder)] if folder else [pathlib.Path.cwd(), *pathlib.Path.cwd().parents, *ROOT.parents]
        self.path = next((o / "_data" / "research.yml" for o in options if (o / "_data" / "research.yml").exists()), None)
        if self.path:
            self.read()

    def need(self):
        if not self.path:
            sys.exit("_data/research.yml was not found. Run this inside the repository or use --site")
        return self

    def read(self):
        self.text = self.path.read_bytes().decode("utf8").replace("\r\n", "\n")
        self.data = yaml.safe_load(self.text)

    def write(self, text):
        data = yaml.safe_load(text)                                     # must still be valid YAML
        ids = [p["id"] for p in data["current"]]
        assert len(ids) == len(set(ids)), "repeated project id"
        assert all(i in ids for i in data["highlighted"]), "a highlighted project is not in the list"
        self.path.write_bytes(text.replace("\n", "\r\n").encode("utf8"))  # the repository uses CRLF
        self.read()
        print("updated", self.path)

    def project(self, i):
        return next((p for p in self.data["current"] if p["id"] == i), None)

    def icons(self):
        return self.path.parent.parent / "_includes" / "icons"


def drawing(name, spec_folder=None, site=None):
    """A drawing is looked up beside the project file, then in the examples and library of step-figures, then in the website."""
    f = f"research-{name}.svg"
    places = [spec_folder, FIGURES / "library", FIGURES / "examples", site.icons() if site and site.path else None]
    return next((p / f for p in places if p and (p / f).exists()), None)


# ---------- checks ----------
def check(p, folder=None, site=None):
    out = []
    E = lambda t: out.append("E " + t)
    W = lambda t: out.append("W " + t)
    for k in FIELDS:
        if not p.get(k):
            E(f"{k} is missing")
    if out:
        return out
    if not re.fullmatch(r"[a-z0-9]{2,12}", str(p["id"])):
        E("id must have 2 to 12 lowercase letters or digits")
    for k, top in (("short", 34), ("title", 95)):
        if len(plain(p[k])) > top:
            E(f"{k} has {len(plain(p[k]))} characters, the limit is {top}")
    words = len(plain(p["text"]).split())
    if not 35 <= words <= 62:
        W(f"text has {words} words, the page looks best between 35 and 62")
    if len(re.findall(r"[.!?](?:\s|$)", plain(p["text"]))) != 3:
        W("text usually has three sentences, problem, approach and result")
    if not re.fullmatch(r"\d{4} to \d{4}", str(p["period"])):
        E("period must look like 2027 to 2030")
    bad = [s for s in p["stages"] if s not in STAGES]
    if bad:
        E(f"stages {bad} do not exist, use {STAGES}")
    if not 3 <= len(p["steps"]) <= 5:
        E(f"{len(p['steps'])} steps, use 3 to 5")
    for i, s in enumerate(p["steps"], 1):
        if set(s) != {"icon", "title", "text"}:
            E(f"step {i} needs exactly icon, title and text")
            continue
        if len(plain(s["title"])) > 26:
            E(f"step {i}, title has {len(plain(s['title']))} characters, the limit is 26")
        if len(plain(s["text"])) > 90:
            E(f"step {i}, text has {len(plain(s['text']))} characters, the limit is 90")
        if not plain(s["text"]).endswith("."):
            W(f"step {i}, text should end with a full stop")
    icons = [s.get("icon") for s in p["steps"]]
    if len(icons) != len(set(icons)):
        E("two steps share the same drawing, the eye reads them as the same action")
    for i in dict.fromkeys([p["icon"], *icons]):
        if not drawing(i, folder, site):
            E(f"there is no drawing research-{i}.svg, choose one from the catalog or draw it with step-figures")
    everything = [p["short"], p["title"], p["text"]] + [s.get(k, "") for s in p["steps"] for k in ("title", "text")]
    for t in everything:
        if set(re.findall(r"</?(\w+)", t)) - {"sub", "sup"}:
            E(f"only <sub> and <sup> are allowed, see {t[:50]}")
        if re.search(r"\bCO2\b|\bH2\b|\bN2\b", t):
            E(f"write the subscript as CO<sub>2</sub>, see {t[:50]}")
        if ":" in plain(t) or "—" in t:
            W(f"the group's texts avoid colons and long dashes, see {t[:50]}")
    return out


def check_listed(p):
    """Checks a project that only goes to the list "Current projects"."""
    out = [f"E {k} is missing" for k in LISTED if not p.get(k)]
    if not p.get("investigator") and not (p.get("member") and p.get("role")):
        out.append("E give the investigator, or the member of the group and their role")
    if p.get("id") and not re.fullmatch(r"[a-z0-9]{2,12}", str(p["id"])):
        out.append("E id must have 2 to 12 lowercase letters or digits")
    if p.get("period") and not re.fullmatch(r"\d{4} to \d{4}", str(p["period"])):
        out.append("E period must look like 2027 to 2030")
    return out


def load(name, site):
    f = pathlib.Path(name)
    if f.suffix in (".yml", ".yaml"):
        return yaml.safe_load(f.read_text(encoding="utf8")), f.resolve().parent
    if site.path and site.project(name):
        return site.project(name), None
    sys.exit(f"{name} is neither a file nor a project of the website")


def report(p, folder, site, listed=False):
    r = check_listed(p) if listed else check(p, folder, site)
    print(f"{p.get('id')}  {'ok' if not r else ''}")
    for x in r:
        print("  ", x)
    if any(x[0] == "E" for x in r):
        sys.exit("Fix the E lines first")


# ---------- figure ----------
def panel_html(p, color, svg, cards=None, at=0):
    css = re.sub(r"(?m)^@import.*$", "", (ROOT / "assets" / "research.css").read_text(encoding="utf8"))   # the font goes inside the file
    body = ""
    if cards:
        body += '<div class="rs-pick">' + "".join(
            f'<button class="{"on" if i == at else ""}" style="--c:{c}">{svg(q["icon"])}<span>{q["short"]}<small>{q["period"]}</small></span></button>' for i, (q, c) in enumerate(cards)) + "</div>"
    steps = "".join(f'<li><div class="rs-disc">{svg(s["icon"])}<b>{i}</b></div><h4>{s["title"]}</h4><p>{s["text"]}</p></li>' for i, s in enumerate(p["steps"], 1))
    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{html.escape(plain(p["title"]))}</title><style>
{render.font_css()}
{css}
body{{margin:0;background:#fff}}sub,sup{{position:relative;line-height:0;vertical-align:baseline}}#research{{width:1168px;padding:{"4px 0 0" if cards else "0"}}}
#research .rs-project li{{animation:none}}#research .rs-panel{{margin-top:{"24px" if cards else "0"}}}</style></head><body>
{render.defs()}<div id="research">{body}<article class="rs-panel rs-project {"ready" if cards else ""}" style="--c:{color};--at:{at};--n:3">
<h3>{p["title"]}</h3><div class="rs-facts"><span><b>{p["grant"]}</b></span><span>{p["period"]}</span><span>Investigator <b>{p["investigator"]}</b></span><span>With {p["collaborators"]}</span></div>
<p>{p["text"]}</p><ol style="--k:{len(p["steps"])}">{steps}</ol></article></div></body></html>'''


def slide(p, color, find, out):
    """Editable slide with the same content. Every text and shape can be changed in PowerPoint."""
    from step_slides import MUTE, NAVY, INK, Deck, tint
    d = Deck()
    d.load([str(find(s["icon"])) for s in p["steps"]] + [str(find(p["icon"]))])
    d.slide()
    long = len(plain(p["title"])) > 62
    d.picture(str(find(p["icon"])), 1104, 14, 120)
    d.text(56, 26, 1030, 84, p["title"], 28 if long else 32, NAVY, bold=True, anchor="middle")
    d.line(56, 128, 1168, 8)
    d.text(56, 150, 1168, 24, [(p["grant"], INK, True), (f"      {p['period']}      Investigator ", MUTE, False), (p["investigator"], INK, True), (f"      With {p['collaborators']}", MUTE, False)], 16)
    d.text(56, 184, 1168, 104, p["text"], 19)
    k = len(p["steps"])
    w = (1168 - 64 - 24 * (k - 1)) / k
    two = any(len(plain(t["title"])) * 10 > w for t in p["steps"])      # some title needs a second line
    d.shape("RECTANGLE", 56, 312, 1168, 356 if two else 332, tint(color, .09), name="Panel")
    d.shape("RECTANGLE", 56, 312, 1168, 8, color, name="Panel bar")
    for i in range(k - 1):
        x = 88 + i * (w + 24)
        d.shape("RECTANGLE", x + 130, 418, w + 24 - 122, 6, tint(color, .4), name=f"Link {i + 1}")
    for i, s in enumerate(p["steps"]):
        x = 88 + i * (w + 24)
        d.shape("OVAL", x + 2, 356, 128, 128, "ffffff", color, 5, name=f"Step {i + 1} circle")
        d.picture(str(find(s["icon"])), x + 22, 376, 88)
        q = d.shape("OVAL", x - 10, 346, 44, 44, color, "ffffff", 3, name=f"Step {i + 1} number")
        d.text(0, 0, 0, 0, str(i + 1), 21, "ffffff", bold=True, align="center", anchor="middle", shape=q)
        d.text(x, 504, w, 52 if two else 28, s["title"], 19, NAVY, bold=True)
        d.text(x, 558 if two else 534, w, 110, s["text"], 16)
    d.save(out)


def figure(p, folder, site, out, place, color):
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    find = lambda i: drawing(i, folder, site)
    svg = lambda i: find(i).read_text(encoding="utf8")
    cards, at = None, 0
    if place:
        site.need()
        others = [site.project(i) for i in site.data["highlighted"] if i != p["id"]][:2]
        at = place - 1
        others.insert(at, p)
        cards = list(zip(others, COLORS))
        color = color or COLORS[at]
    color = color or COLORS[0]
    page = panel_html(p, color, svg, cards, at)
    name = f"{p['id']}{'-cards' if cards else ''}"
    (out / f"{name}.html").write_text(page, encoding="utf8")
    with render.browser() as b:
        t = b.new_page(viewport={"width": 1168, "height": 900}, device_scale_factor=3)
        t.set_content(page)
        t.evaluate("document.fonts.ready")
        t.locator("#research").screenshot(path=str(out / f"{name}.png"))
        h = t.locator("#research").bounding_box()["height"]
        cut = t.evaluate("[...document.querySelectorAll('.rs-project h4')].filter(e => e.scrollWidth > e.clientWidth + 1).length")
        t.pdf(path=str(out / f"{name}.pdf"), width="1168px", height=f"{int(h) + 2}px", print_background=True, page_ranges="1")
    if cut:
        print("W a step title does not fit its column")
    print("saved", out / f"{name}.html", "with .png and .pdf")
    if not cards:
        slide(p, color, find, out / f"{name}.pptx")


# ---------- changes to the website file ----------
def quote(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


def block_listed(p):
    text = yaml.safe_dump([p], allow_unicode=True, sort_keys=False, width=10000)
    return "".join(f"  {line}\n" for line in text.splitlines())


def block(p):
    steps = "".join(f"      - {{ icon: {s['icon']}, title: {quote(s['title'])}, text: {quote(s['text'])} }}\n" for s in p["steps"])
    return (f"  - id: {p['id']}\n    short: {quote(p['short'])}\n    title: {quote(p['title'])}\n    icon: {p['icon']}\n    stages: [{', '.join(p['stages'])}]\n"
            f"    grant: {p['grant']}\n    period: {p['period']}\n    investigator: {p['investigator']}\n    collaborators: {p['collaborators']}\n    text: {quote(p['text'])}\n    steps:\n{steps}")


def add(p, folder, site):
    site.need()
    if site.project(p["id"]):
        sys.exit(f"{p['id']} is already on the website")
    listed = not p.get("steps")
    for i in [] if listed else dict.fromkeys([p["icon"], *(s["icon"] for s in p["steps"])]):
        target = site.icons() / f"research-{i}.svg"
        if not target.exists():
            target.write_bytes((drawing(i, folder, site).read_text(encoding="utf8").strip() + "\r\n").encode("utf8"))
            print("copied", target)
    mark = "\n# Newest first."
    assert site.text.count(mark) == 1, "the comment before the finished projects was not found"
    site.write(site.text.replace(mark, (block_listed(p) if listed else block(p)) + mark))
    print(f"{p['id']} is now in the list of current projects. " + ("Its panel is not written yet" if listed else "Use  highlight  to show it among the three cards"))


def highlight(ids, site):
    site.need()
    if len(ids) != 3 or len(set(ids)) != 3:
        sys.exit("give three different ids")
    missing = [i for i in ids if not site.project(i)]
    if missing:
        sys.exit(f"{missing} are not current projects, see  list")
    for i in ids:
        lack = [k for k in FIELDS if not site.project(i).get(k)]
        if lack:
            sys.exit(f"{i} cannot be featured yet, write first {', '.join(lack)}")
    site.write(re.sub(r"(?m)^highlighted: \[[^\]]*\]", f"highlighted: [{', '.join(ids)}]", site.text, count=1))


def close(i, role, grant, site):
    p = site.need().project(i)
    if not p:
        sys.exit(f"{i} is not a current project")
    if i in site.data["highlighted"]:
        sys.exit(f"{i} is highlighted. Choose another three with  highlight  first")
    a, b = p["period"].split(" to ")
    t = site.text
    start = t.index(f"  - id: {i}\n")
    end = re.search(r"\n(?=  - id: |  # |\n# Newest first\.)", t[start:]).start() + start + 1
    t = t[:start] + t[end:]
    entry = f"finished:\n  - years: \"{a if a == b else a + '–' + b}\"\n    title: {quote(p['title'])}\n    grant: {grant or p['grant']}\n    role: {role}\n"
    assert t.count("\nfinished:\n") == 1
    site.write(t.replace("finished:\n", entry, 1))


def show(site):
    d = site.need().data
    for p in d["current"]:
        place = d["highlighted"].index(p["id"]) + 1 if p["id"] in d["highlighted"] else "-"
        print(f"{place}  {p['id']:<12} {p['period']:<14} {p['grant']:<22} {plain(p['short'])}")


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("--site", help="folder of the step-webpage repository")
    s = a.add_subparsers(dest="do", required=True)
    for k in ("check", "add"):
        s.add_parser(k).add_argument("project")
    f = s.add_parser("figure"); f.add_argument("project"); f.add_argument("--out", default="figures"); f.add_argument("--cards", type=int, choices=(1, 2, 3)); f.add_argument("--color")
    s.add_parser("highlight").add_argument("ids", nargs="+")
    c = s.add_parser("close"); c.add_argument("id"); c.add_argument("--role", required=True); c.add_argument("--grant")
    s.add_parser("list")
    o = a.parse_args()
    site = Site(o.site)
    if o.do == "list":
        show(site)
    elif o.do == "highlight":
        highlight(o.ids, site)
    elif o.do == "close":
        close(o.id, o.role, o.grant, site)
    else:
        p, folder = load(o.project, site)
        report(p, folder, site, listed=o.do == "add" and not p.get("steps"))
        if o.do == "figure":
            figure(p, folder, site, o.out, o.cards, o.color)
        elif o.do == "add":
            add(p, folder, site)

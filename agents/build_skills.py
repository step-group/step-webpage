#!/usr/bin/env python3
"""Keeps the agents equal to the website and packs them as skills.

    python agents/build_skills.py            copies, checks, draws the catalog and writes agents/dist/*.skill
    python agents/build_skills.py --check    only says whether something is out of date

The website is the source. Drawings come from _includes/icons and the style of the project panel from css/research.css.
"""
import pathlib
import subprocess
import sys
import zipfile

AGENTS = pathlib.Path(__file__).resolve().parent
SITE = AGENTS.parent
NAMES = ["step-website-style", "step-figures", "step-projects"]
only_check = "--check" in sys.argv


def lf(p):
    return p.read_bytes().replace(b"\r\n", b"\n")


pairs = [(f, AGENTS / "step-figures" / "library" / f.name) for f in sorted((SITE / "_includes" / "icons").glob("*.svg"))]
pairs.append((SITE / "css" / "research.css", AGENTS / "step-projects" / "assets" / "research.css"))
old = [(a, b) for a, b in pairs if not b.exists() or lf(b) != lf(a)]
for a, b in old:
    print("out of date" if only_check else "copied", b.relative_to(SITE))
    if not only_check:
        b.write_bytes(lf(a))
catalog = (AGENTS / "step-figures" / "references" / "catalog.md").read_text(encoding="utf8")
missing = [b.stem for _, b in pairs[:-1] if b.stem != "defs" and f"`{b.stem}`" not in catalog]
if missing:
    print("add to step-figures/references/catalog.md", ", ".join(missing))
if only_check:
    sys.exit(1 if old or missing else 0)


def run(*args):
    if subprocess.run([sys.executable, *map(str, args)]).returncode:
        sys.exit("stopped, fix the problem above")


figures = AGENTS / "step-figures"
drawings = [f for f in (figures / "library").glob("*.svg") if f.stem != "defs" and not f.stem.startswith("link-")]
run(figures / "scripts" / "check_icon.py", *sorted(drawings))
if old or not (figures / "assets" / "catalog.png").exists():
    run(figures / "scripts" / "render.py", "catalog", "--out", figures / "assets" / "catalog.png")

dist = AGENTS / "dist"
dist.mkdir(exist_ok=True)
for name in NAMES:
    target = dist / f"{name}.skill"
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted((AGENTS / name).rglob("*")):
            if f.is_file() and "__pycache__" not in f.parts:
                z.write(f, f"{name}/{f.relative_to(AGENTS / name).as_posix()}")
    print("built", target.relative_to(SITE), f"{target.stat().st_size // 1024} KB")

#!/usr/bin/env python3
"""Builds the website on this computer and photographs the pages.

    python shots.py teaching research --out shots         desktop, tablet and phone, with a report of problems
    python shots.py --all --compare shots-before          says which pages changed since another run

It needs Jekyll (see references/workflow.md) and `pip install playwright`. Nothing is published.
"""
import argparse
import contextlib
import functools
import http.server
import os
import pathlib
import shlex
import shutil
import subprocess
import sys
import tempfile
import threading

HERE = pathlib.Path(__file__).resolve().parent
start = pathlib.Path.cwd().resolve()
site = next((p for p in (start, *start.parents, *HERE.parents) if (p / "_config.yml").exists()), None)
SIZES = {"desktop": 1366, "tablet": 820, "phone": 390}
PROBE = """() => ({
  overflow: document.documentElement.scrollWidth - innerWidth,
  broken: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.src),
  h1: document.querySelectorAll('h1').length,
  cut: [...document.querySelectorAll('h1,h2,h3,h4,button,a,p')].filter(e => e.offsetWidth && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow === 'hidden').length,
  orphans: [...document.querySelectorAll('p')].filter(p => { if (p.children.length || !p.firstChild || p.offsetHeight < 70) return false;
    const r = document.createRange(); r.selectNodeContents(p); const l = [...r.getClientRects()]; return l.length > 2 && l[l.length - 1].width < p.clientWidth * .12; }).map(p => p.textContent.trim().slice(-40)) })"""


def build(folder, jekyll):
    conf = folder / "local.yml"
    conf.write_text('url: "http://localhost:4173"\n')
    env = dict(os.environ, LANG="C.UTF-8", PAGES_REPO_NWO="step-group/step-webpage")
    env.setdefault("BUNDLE_GEMFILE", str(HERE.parent / "assets" / "Gemfile"))            # the same version as GitHub Pages
    alone = {k: v for k, v in env.items() if k != "BUNDLE_GEMFILE"}
    alone["JEKYLL_NO_BUNDLER_REQUIRE"] = "true"
    options = [(jekyll, env)] if jekyll else [("bundle exec jekyll", env), ("jekyll", alone)]
    errors = ""
    for command, e in options:
        if not shutil.which(shlex.split(command)[0]):
            errors += f"{command} is not installed\n"
            continue
        r = subprocess.run([*shlex.split(command), "build", "--config", f"{site / '_config.yml'},{conf}", "-s", str(site), "-d", str(folder / "www" / "step-webpage")], env=e, capture_output=True, text=True, shell=os.name == "nt")
        if not r.returncode:
            return
        errors += f"{command}\n{r.stdout[-700:]}{r.stderr[-700:]}\n"
    sys.exit(f"Jekyll could not build the site. See references/workflow.md\n{errors}")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def translate_path(self, path):
        p = pathlib.Path(super().translate_path(path))
        return str(p.with_name(p.name + ".html")) if not p.suffix and p.with_name(p.name + ".html").exists() else str(p)


@contextlib.contextmanager
def serve(folder):
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 4173), functools.partial(Quiet, directory=str(folder)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    try:
        yield
    finally:
        s.shutdown()


def launch(p):
    for o in ({}, {"channel": "chrome"}, {"channel": "msedge"}):
        with contextlib.suppress(Exception):
            return p.chromium.launch(**o)
    sys.exit("No browser was found. Install Chrome or Edge, or run  playwright install chromium")


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("pages", nargs="*", help="names such as research, or home")
    a.add_argument("--all", action="store_true"); a.add_argument("--out", default="shots"); a.add_argument("--compare"); a.add_argument("--jekyll", help='for example "bundle exec jekyll"')
    o = a.parse_args()
    if not site:
        sys.exit("run this inside step-webpage")
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit("Playwright is missing. Install it with  pip install playwright")
    pages = o.pages if o.pages and not o.all else ["home", "people", "research", "publications", "positions", "news"] + [q for q in o.pages]
    out = pathlib.Path(o.out); out.mkdir(parents=True, exist_ok=True)
    problems = 0
    with tempfile.TemporaryDirectory() as t:
        t = pathlib.Path(t)
        build(t, o.jekyll)
        with serve(t / "www"), sync_playwright() as p:
            b = launch(p)
            for size, w in SIZES.items():
                q = b.new_page(viewport={"width": w, "height": 850}, reduced_motion="reduce")
                notes = []
                q.on("pageerror", lambda e: notes.append(f"script error, {e}"))
                q.on("response", lambda r: notes.append(f"{r.status} {r.url}") if r.status >= 400 and "localhost" in r.url else None)
                for name in pages:
                    notes.clear()
                    q.goto(f"http://localhost:4173/step-webpage/{'' if name == 'home' else name}")
                    with contextlib.suppress(Exception):
                        q.wait_for_load_state("networkidle", timeout=6000)
                    q.wait_for_timeout(500)
                    r = q.evaluate(PROBE)
                    if r["overflow"] > 0: notes.append(f"the page is {r['overflow']} px wider than the screen")
                    if r["h1"] != 1: notes.append(f"{r['h1']} main titles, there must be one")
                    if r["cut"]: notes.append(f"{r['cut']} texts are cut")
                    if size == "desktop": notes += [f"a paragraph ends in a very short line, ...{x}" for x in r["orphans"]]
                    notes += [f"broken picture {x}" for x in r["broken"]]
                    f = out / f"{name}-{size}.png"
                    q.screenshot(path=str(f), full_page=True)
                    if o.compare:
                        old = pathlib.Path(o.compare) / f.name
                        notes.append("" if old.exists() and old.read_bytes() == f.read_bytes() else "looks different from the other run" if old.exists() else "is new")
                    notes = [x for x in notes if x]
                    problems += len(notes)
                    print(f"{name:<14}{size:<9}{'ok' if not notes else ' | '.join(notes)}")
                q.close()
            b.close()
    print(f"pictures in {out}, {problems} notes. Now look at the pictures")

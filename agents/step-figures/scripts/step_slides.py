#!/usr/bin/env python3
"""Editable PowerPoint pieces in the STEP style. Needs `pip install python-pptx playwright`.

    python step_slides.py library --out STEP-drawings.pptx       a deck with every drawing, to copy and paste

Other scripts import `Deck`, for example step-projects/scripts/project.py. Coordinates are in pixels of a
1280 x 720 slide. Text is real text in Plus Jakarta Sans, a free Google font that must be installed on the computer.
"""
import argparse
import pathlib
import re
import sys
import tempfile

import render

LINE = ["00a56a", "009386", "0083a0", "0073b1", "004a73", "299985"]
NAVY, INK, MUTE = "003c5b", "3b393a", "626066"


def tint(color, share):
    """Colour mixed with white, as color-mix does on the website."""
    c = color.lstrip("#")
    return "".join(f"{round(int(c[i:i + 2], 16) * share + 255 * (1 - share)):02x}" for i in (0, 2, 4))


class Deck:
    def __init__(self):
        try:
            from pptx import Presentation
        except ImportError:
            sys.exit("python-pptx is missing. Install it with  pip install python-pptx")
        self.p = Presentation()
        self.p.slide_width, self.p.slide_height = self.px(1280), self.px(720)
        self.tmp = tempfile.TemporaryDirectory()
        self.pictures = {}

    @staticmethod
    def px(v):
        return int(v * 9525)

    def load(self, names, color="#003c5b", px=700):
        """Prepares the drawings as transparent pictures, all in one browser session."""
        todo = [i for i in dict.fromkeys(names) if i not in self.pictures]
        with render.browser() as b:
            for i in todo:
                p = b.new_page(viewport={"width": 350, "height": 350}, device_scale_factor=px / 350)
                p.set_content(f"<style>body{{margin:0}}svg{{display:block;width:350px;height:350px}}</style>{render.standalone(render.read(i), color)}")
                f = pathlib.Path(self.tmp.name) / f"{len(self.pictures)}.png"
                p.locator("svg").screenshot(path=str(f), omit_background=True)
                p.close()
                self.pictures[i] = f

    def slide(self, title=None):
        self.s = self.p.slides.add_slide(self.p.slide_layouts[6])
        if title:
            self.text(56, 30, 1168, 56, title, 32, NAVY, bold=True, anchor="middle")
            self.line(56, 92, 1168, 8)
        return self.s

    def shape(self, kind, x, y, w, h, fill=None, line=None, width=0, name=None):
        from pptx.dml.color import RGBColor
        from pptx.enum.shapes import MSO_SHAPE
        q = self.s.shapes.add_shape(getattr(MSO_SHAPE, kind), self.px(x), self.px(y), self.px(w), self.px(h))
        style = q._element.find("{http://schemas.openxmlformats.org/presentationml/2006/main}style")
        if style is not None:
            q._element.remove(style)                                    # no theme shadow or outline
        if fill:
            q.fill.solid(); q.fill.fore_color.rgb = RGBColor.from_string(fill.lstrip("#").upper())
        else:
            q.fill.background()
        if line:
            q.line.color.rgb = RGBColor.from_string(line.lstrip("#").upper()); q.line.width = self.px(width)
        else:
            q.line.fill.background()
        if name:
            q.name = name
        return q

    def line(self, x, y, w, h):
        """The STEP line."""
        for i, c in enumerate(LINE):
            self.shape("RECTANGLE", x + w * i / 6, y, w / 6 + .5, h, c, name=f"STEP line {i + 1}")

    def text(self, x, y, w, h, parts, size=16, color=INK, bold=False, align="left", anchor="top", shape=None):
        """parts is a text or a list of (text, color, bold). <sub> and <sup> are kept."""
        from pptx.dml.color import RGBColor
        from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
        from pptx.util import Pt
        q = shape or self.s.shapes.add_textbox(self.px(x), self.px(y), self.px(w), self.px(h))
        t = q.text_frame
        t.word_wrap = True
        t.margin_left = t.margin_right = t.margin_top = t.margin_bottom = 0
        t.vertical_anchor = {"top": MSO_ANCHOR.TOP, "middle": MSO_ANCHOR.MIDDLE}[anchor]
        g = t.paragraphs[0]
        g.alignment = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER}[align]
        for body, col, strong in ([(parts, color, bold)] if isinstance(parts, str) else parts):
            for piece in re.split(r"(<su[bp]>.*?</su[bp]>)", body):
                if not piece:
                    continue
                m = re.match(r"<(su[bp])>(.*?)</su[bp]>", piece)
                r = g.add_run()
                r.text = m[2] if m else piece
                r.font.name, r.font.size, r.font.bold = "Plus Jakarta Sans", Pt(size * .75), strong
                r.font.color.rgb = RGBColor.from_string(col.lstrip("#").upper())
                if m:
                    r._r.get_or_add_rPr().set("baseline", "-25000" if m[1] == "sub" else "30000")
        return q

    def picture(self, name, x, y, w):
        q = self.s.shapes.add_picture(str(self.pictures[name]), self.px(x), self.px(y), self.px(w), self.px(w))
        q.name = name
        q._element.nvPicPr.cNvPr.set("descr", f"STEP drawing {name}")
        return q

    def save(self, out):
        self.p.save(str(out))
        print("saved", out)


def library(out):
    d = Deck()
    sets = [(t, [str(f) for f in files]) for t, files, _ in render.groups() if t != "Links"]
    d.load([f for _, files in sets for f in files])
    for title, files in sets:
        for k in range(0, len(files), 12):
            d.slide(title)
            for i, f in enumerate(files[k:k + 12]):
                x, y = 56 + (i % 6) * 196, 130 + (i // 6) * 285
                d.picture(f, x + 13, y, 170)
                d.text(x, y + 184, 196, 24, pathlib.Path(f).stem, 15, MUTE, align="center")
    d.save(out)


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = a.add_subparsers(dest="do", required=True)
    c = s.add_parser("library"); c.add_argument("--out", default="STEP-drawings.pptx")
    library(a.parse_args().out)

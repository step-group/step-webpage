"""Worked example. Two new drawings for a project on supercritical extraction of flavonoids.

    python draw_flavonoids.py        writes research-sfe.svg and research-plant.svg in this folder
"""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "scripts"))
from step_draw import *

# Supercritical extraction. Read from left to right, CO2 cylinder, extractor with a bed of plant, separator with extract
sfe = shadow(60, 111, 50)
sfe += pipe("M21 38V22H56V32") + pipe("M66 98H86")
sfe += cylinder(9, 36, 24, 72)
sfe += column(42, 28, 28, 80, bed=(46, 90, "gTeal"))
sfe += "".join(f'<path d="M{n(x)} {n(y)}c0-5 4-7 8-7 0 5-3 8-8 7z" fill="#007065" {F}/>' for x, y in ((47, 62), (56, 74), (47, 86), (57, 54)))
sfe += vessel(82, 62, 26, 46, [(20, "gSand", "#fdf1d8")], r=8) + f'<rect x="79" y="54" width="32" height="9" rx="2" fill="url(#gSteel)" {L}/>'
sfe += pipe("M95 54V42") + gauge(95, 33, 9)
sfe += co2(16, 10, .8, -15) + co2(38, 14, .7, 20)

# Plant with a flavonoid. The molecule is generic, two rings joined by a bond
plant = shadow(46, 110, 30) + '<path d="M42 107C40 84 41 60 46 34" stroke="#007065" stroke-width="3"/>'
plant += leaf(42, 86, .95) + leaf(41, 78, .95, flip=True) + leaf(43, 54, .8) + leaf(42, 50, .7, flip=True) + leaf(46, 34, .6, -45)
plant += bond(89, 81, 98, 91) + ring(84, 72, .95, 0, tips=((5, "sSand"),)) + ring(103, 97, .75, 30, fill="sNavy", tips=((2, "sSand"),))

if __name__ == "__main__":
    save("research-sfe", sfe, HERE)
    save("research-plant", plant, HERE)

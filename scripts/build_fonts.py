#!/usr/bin/env python3
"""Subset the three OFL fonts to the characters the app uses.

Usage: pip install fonttools brotli
       python3 scripts/build_fonts.py <folder with the original TTFs>

Originals: github.com/google/fonts, ofl/huninn, ofl/andika, ofl/gabarito.
Run it again whenever content/curriculum.json gains new Han characters.
"""
import pathlib
import sys
import unicodedata

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "fonts"

used = set((ROOT / "src/data/content.json").read_text("utf-8"))
for p in [*ROOT.glob("src/**/*.ts*"), ROOT / "index.html"]:
    used |= set(p.read_text("utf-8"))
han = {ord(c) for c in used if unicodedata.name(c, "").startswith("CJK UNIFIED")} | set(map(ord, "，。？！、：；「」＿"))
latin = {*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x300, 0x30E), 0x1E3E, 0x1E3F, 0x2013, 0x2014, 0x2018, 0x2019,
         0x201C, 0x201D, 0x2026, 0x2192, 0x207F, 0xFF3F}
latin |= {ord(c) for c in unicodedata.normalize("NFC", "".join(used)) if 0x1E00 <= ord(c) < 0x1F00}


def make(src, dst, codepoints):
    options = subset.Options(flavor="woff2", layout_features=["*"], notdef_outline=True)
    font = subset.load_font(str(pathlib.Path(sys.argv[1]) / src), options)
    s = subset.Subsetter(options)
    s.populate(unicodes=codepoints)
    s.subset(font)
    subset.save_font(font, str(OUT / dst), options)
    print(dst, (OUT / dst).stat().st_size // 1024, "KB")


OUT.mkdir(parents=True, exist_ok=True)
make("Huninn-Regular.ttf", "huninn.woff2", han)
make("Andika-Regular.ttf", "andika.woff2", latin)
make("Andika-Bold.ttf", "andika-bold.woff2", latin)
make("Gabarito.ttf", "gabarito.woff2", latin)

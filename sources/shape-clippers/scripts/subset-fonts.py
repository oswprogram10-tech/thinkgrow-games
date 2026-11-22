#!/usr/bin/env python3
"""Make small woff2 fonts that hold only the characters this game shows.

The full Korean fonts are 2 MB (Jua) and 7 MB (Gowun Dodum). The game only needs the characters in its
own source (stage texts, buttons, hints), so each font is cut down to those characters plus printable ASCII
and a few symbols. Run again after adding new Korean text; characters that are missing simply fall back to
the next font in the stack (system sans-serif), so nothing breaks, it only looks different.

Usage (needs: pip install fonttools brotli):
  python3 scripts/subset-fonts.py <Jua-Regular.ttf> <GowunDodum-Regular.ttf>
Fonts: https://github.com/google/fonts/tree/main/ofl/jua and .../ofl/gowundodum (SIL Open Font License 1.1).
"""
import pathlib
import sys

from fontTools import subset

HERE = pathlib.Path(__file__).resolve().parent.parent
EXTRA = "".join(chr(c) for c in range(0x20, 0x7F)) + "·×÷°±−–—…•✔→←↶↷↺“”‘’「」（）％"


def used_text() -> str:
    text = set(EXTRA)
    for path in list((HERE / "src").rglob("*.ts")) + list((HERE / "src").rglob("*.tsx")) + [HERE / "index.html"]:
        text.update(path.read_text(encoding="utf-8"))
    return "".join(sorted(ch for ch in text if ch >= " "))


def make(src: str, out: str, text: str) -> None:
    options = subset.Options()
    options.flavor = "woff2"
    options.hinting = False
    options.desubroutinize = True
    options.name_IDs = ["*"]  # keep the license and copyright names
    font = subset.load_font(src, options)
    sub = subset.Subsetter(options)
    sub.populate(text=text)
    sub.subset(font)
    subset.save_font(font, out, options)
    print(f"{out}: {pathlib.Path(out).stat().st_size} bytes")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    text = used_text()
    print(f"{len(text)} characters")
    make(sys.argv[1], str(HERE / "src/fonts/jua.woff2"), text)
    make(sys.argv[2], str(HERE / "src/fonts/gowun-dodum.woff2"), text)

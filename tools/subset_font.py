"""Run with Python + fonttools + brotli after editing display text."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
fonts = root / "assets/fonts"
font = TTFont(fonts / "SmileySans-Oblique.ttf.woff2")
chars = set(range(32, 127))
for directory in [root, root / "projects", root / "lab", root / "about"]:
    for source in directory.iterdir():
        if source.suffix in {".html", ".css", ".js"}:
            chars.update(map(ord, source.read_text(encoding="utf-8")))

options = subset.Options()
options.name_IDs = ["*"]
builder = subset.Subsetter(options)
builder.populate(unicodes=chars)
builder.subset(font)
# The OFL reserves the upstream family name. Keep the copyright and license.
names = {1: "Portfolio Display", 2: "Regular", 3: "PortfolioDisplay-Regular-1",
         4: "Portfolio Display Regular", 6: "PortfolioDisplay-Regular",
         16: "Portfolio Display", 17: "Regular"}
for record in font["name"].names:
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())
font.flavor = "woff2"
font.save(fonts / "portfolio-display.woff2")

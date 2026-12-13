"""Build a static release into a fresh directory, without studies or private files."""
import hashlib
import re
import shutil
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=False)
bundle = out / "bundles"
bundle.mkdir()
shutil.copytree(root / "assets", out / "assets")
for path in [root / "edgeone.json", *root.glob("*.txt")]:
    shutil.copy2(path, out)

def emit(data, suffix):
    name = hashlib.sha256(data).hexdigest()[:20] + suffix
    (bundle / name).write_bytes(data)
    return name

def build(page):
    prefix = "./" if page.parent == root else "../"
    html = page.read_text()
    styles = re.compile(r'<link rel="stylesheet" href="([^"?]+)(?:\?[^"]+)?"(?: media="([^"]+)")?\s*/?>')
    parts = []
    for path, media in styles.findall(html):
        source = (page.parent / path).resolve()
        css = source.read_text()
        def rebase(match):
            target = (source.parent / match[1]).resolve().relative_to(root)
            return 'url("' + prefix + target.as_posix() + '")'
        css = re.sub(r"""url\(["']?(?!data:)([.\w/-]+)["']?\)""", rebase, css)
        parts.append('@media ' + media + ' {\n' + css + '\n}' if media else css)
    assert len(parts) >= 6, page
    # A cold visit should paint without a second round trip for styles.
    css = '\n'.join(parts)
    assert '</style' not in css.lower()
    html = styles.sub('<!-- bundle -->', html, count=1)
    html = styles.sub('', html).replace('<!-- bundle -->', '<style>' + css + '</style>')

    def script(match):
        path = (page.parent / match[1]).resolve()
        name = emit(path.read_bytes(), '.js')
        return prefix + 'bundles/' + name
    html = re.sub(r'(?<=")(\.{1,2}/[\w./-]+\.js)(?:\?[^"]*)?(?=")', script, html)
    dest = out / page.relative_to(root)
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(html)

build(root / 'index.html')
for directory in ('about', 'projects', 'lab'):
    for page in (root / directory).glob('*.html'):
        build(page)

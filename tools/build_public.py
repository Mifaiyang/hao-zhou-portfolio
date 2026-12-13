"""Build a static release into a fresh directory, without studies or private files."""
import hashlib
import re
import shutil
import sys
import subprocess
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

# Old HTML could be retained for a year. Keep its original static paths,
# independent of edits to the current sources. Never publish studies or tools.
def historical(revision, path):
    return subprocess.check_output(['git', 'show', revision + ':' + path], cwd=root)

early = '01cd289874ca9c8d22f61795d5e485085277d5fb'
last = 'cb92c6ef118c271ed529cb19165b3ab9899baabb'
inline = 'a3f7fccec65dbeff8472b871ea28d8fe6d0afc3b'
paths = subprocess.check_output(
    ['git', 'ls-tree', '-r', '--name-only', last], cwd=root, text=True)
for path in paths.splitlines():
    if not re.fullmatch(r'(?:(?:about|lab|projects)/)?[\w.-]+\.(?:js|css)', path):
        continue
    data = historical(last, path)
    if path.endswith('.js'):
        emit(historical(inline, path), '.js')
        previous = historical(early, path)
        if previous != data:
            # Both generations used the same URLs. Only the later HTML
            # includes compact.css, including when viewed on a desktop.
            data = (b"""if (document.querySelector('link[href*="compact.css"]')) {\n"""
                    + data + b'\n} else {\n' + previous + b'\n}\n')
    (out / path).write_bytes(data)

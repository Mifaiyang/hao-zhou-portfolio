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

def minify_css(css):
    assert '\x00' not in css
    literals = []
    def keep(match):
        text = match.group(0)
        if text.startswith('/*'):
            return ' '
        idx = len(literals)
        literals.append(text)
        return f'\x00L{idx}\x00'
    pattern = re.compile(
        r'/\*[\s\S]*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|url\(\s*[^)"\'\s]+\s*\)'
    )
    css = pattern.sub(keep, css)
    css = re.sub(r'\s+', ' ', css)
    css = re.sub(r'\s*([{};,])\s*', r'\1', css)
    css = re.sub(r':\s+', ':', css)
    css = re.sub(r'\s*([>~])\s*', r'\1', css)
    css = re.sub(r'\(\s+', '(', css)
    css = re.sub(r'\s+\)', ')', css)
    css = css.replace(';}', '}')
    css = re.sub(r'\x00L(\d+)\x00', lambda m: literals[int(m.group(1))], css)
    return css.strip()

def rebase_css(css, source, url_prefix):
    def rebase(match):
        target = (source.parent / match[1]).resolve().relative_to(root)
        return 'url("' + url_prefix + target.as_posix() + '")'
    return re.sub(r"""url\(["']?(?!data:)([.\w/-]+)["']?\)""", rebase, css)

def is_desktop_font_sheet(media, css):
    if not media or 'min-width' not in media:
        return False
    stripped = re.sub(r'/\*[\s\S]*?\*/', '', css).strip()
    # Only defer sheets consisting solely of @font-face rules so layout CSS never flashes.
    without_fontface = re.sub(r'@font-face\s*\{[^{}]*\}', '', stripped).strip()
    return '@font-face' in stripped and not without_fontface

def desktop_font_loader(href, media):
    return (
        f'<script>(m=>{{const f=()=>{{if(!m.matches)return false;'
        f'const l=document.createElement("link");l.rel="stylesheet";'
        f'l.media={media!r};l.href={href!r};document.head.append(l);return true}};'
        f'if(!f()){{const c=()=>{{if(f())m.removeEventListener?'
        f'm.removeEventListener("change",c):m.removeListener(c)}};'
        f'm.addEventListener?m.addEventListener("change",c):m.addListener(c)}}'
        f'}})(matchMedia({media!r}))</script>'
        f'<noscript><link rel="stylesheet" href="{href}" media="{media}"></noscript>'
    )

def build(page):
    prefix = "./" if page.parent == root else "../"
    html = page.read_text()
    styles = re.compile(r'<link rel="stylesheet" href="([^"?]+)(?:\?[^"]+)?"(?: media="([^"]+)")?\s*/?>')
    parts = []
    font_bundles = {}
    for path, media in styles.findall(html):
        source = (page.parent / path).resolve()
        raw_css = source.read_text()
        if is_desktop_font_sheet(media, raw_css):
            font_css = minify_css(rebase_css(raw_css, source, '../'))
            font_bundles[(path, media)] = emit(font_css.encode(), '.css')
            continue
        css = rebase_css(raw_css, source, prefix)
        parts.append('@media ' + media + ' {\n' + css + '\n}' if media else css)
    assert len(parts) >= 6, page
    # A cold visit should paint without a second round trip for styles.
    css = minify_css('\n'.join(parts))
    assert '</style' not in css.lower()
    inlined = False
    def replace_style(match):
        nonlocal inlined
        key = (match.group(1), match.group(2) or '')
        if key in font_bundles:
            return desktop_font_loader(prefix + 'bundles/' + font_bundles[key], key[1])
        if not inlined:
            inlined = True
            return '<style>' + css + '</style>'
        return ''
    html = styles.sub(replace_style, html)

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

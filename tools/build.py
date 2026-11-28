#!/usr/bin/env python3
"""Tunika Hisob — yig'ish: src/ -> dist/ (bitta index.html, sw.js, manifest, ikonlar)."""
import base64, hashlib, json, os, re, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DIST = os.path.join(ROOT, 'src'), os.path.join(ROOT, 'dist')
FP = os.path.join(ROOT, 'fontpkg', 'node_modules')
os.makedirs(DIST, exist_ok=True)

LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
CYR = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'
FONTS = [
    ('Onest', '100 900', f'{FP}/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2', LATIN),
    ('Onest', '100 900', f'{FP}/@fontsource-variable/onest/files/onest-cyrillic-wght-normal.woff2', CYR),
    ('Big Shoulders Display', '100 900', f'{FP}/@fontsource-variable/big-shoulders-display/files/big-shoulders-display-latin-wght-normal.woff2', LATIN),
    ('Big Shoulders Stencil Display', '800', f'{FP}/@fontsource/big-shoulders-stencil-display/files/big-shoulders-stencil-display-latin-800-normal.woff2', LATIN),
]

def fonts_css():
    out = []
    for fam, w, path, rng in FONTS:
        b64 = base64.b64encode(open(path, 'rb').read()).decode()
        out.append(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b64}) format('woff2');unicode-range:{rng}}}")
    return '\n'.join(out)

def build(fb_config=None):
    js_files = ['core.js', 'ui.js', 'views.js', 'forms.js', 'settings.js', 'sync.js', 'boot.js']
    js = '\n'.join(open(os.path.join(SRC, f), encoding='utf-8').read() for f in js_files)
    if fb_config:
        js = re.sub(r'/\*FB_CONFIG\*/.*?/\*END\*/', '/*FB_CONFIG*/' + json.dumps(fb_config) + '/*END*/', js, flags=re.S)
    css = open(os.path.join(SRC, 'styles.css'), encoding='utf-8').read()
    html = open(os.path.join(SRC, 'index.template.html'), encoding='utf-8').read()
    html = html.replace('/*FONTS*/', fonts_css()).replace('/*CSS*/', css).replace('/*JS*/', js)
    open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8').write(html)
    ver = re.search(r"APP_VER = '([^']+)'", js).group(1) + '-' + hashlib.sha1(html.encode()).hexdigest()[:8]
    sw = open(os.path.join(SRC, 'sw.js'), encoding='utf-8').read().replace('__VER__', ver)
    open(os.path.join(DIST, 'sw.js'), 'w', encoding='utf-8').write(sw)
    manifest = {
        'name': 'Tunika Hisob', 'short_name': 'Tunika', 'description': 'Tunika va profil savdosi hisob-kitobi',
        'lang': 'uz', 'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
        'background_color': '#DCE1E5', 'theme_color': '#353B41',
        'icons': [
            {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
            {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': 'icon-maskable.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
    }
    json.dump(manifest, open(os.path.join(DIST, 'manifest.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    icons()
    open(os.path.join(DIST, '.nojekyll'), 'w').write('')
    print('OK', ver, f"{os.path.getsize(os.path.join(DIST, 'index.html'))//1024} KB")

def draw_icon(size, safe=1.0, rounded=True):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    graphite, yellow, zinc = (53, 59, 65, 255), (242, 177, 5, 255), (220, 225, 229, 255)
    if rounded: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=graphite)
    else: d.rectangle([0, 0, S, S], fill=graphite)
    # profnastil kesimi: sariq trapetsiya qovurg'alar
    m = S * (1 - safe) / 2
    w = S - 2 * m
    base_y, top_y = m + w * .70, m + w * .34
    ribs = 3
    period = w / ribs
    pts = [(m, base_y)]
    for i in range(ribs):
        x0 = m + i * period
        pts += [(x0 + period * .18, base_y), (x0 + period * .32, top_y), (x0 + period * .68, top_y), (x0 + period * .82, base_y)]
    pts += [(m + w, base_y), (m + w, m + w * .80), (m, m + w * .80)]
    d.polygon(pts, fill=yellow)
    # pastdagi rux chiziq
    d.rectangle([m, m + w * .86, m + w, m + w * .90], fill=zinc)
    return im.resize((size, size), Image.LANCZOS)

def icons():
    draw_icon(192).save(os.path.join(DIST, 'icon-192.png'))
    draw_icon(512).save(os.path.join(DIST, 'icon-512.png'))
    draw_icon(512, safe=.72, rounded=False).save(os.path.join(DIST, 'icon-maskable.png'))
    ap = Image.new('RGBA', (180, 180), (53, 59, 65, 255)); ap.alpha_composite(draw_icon(180, safe=.86, rounded=False))
    ap.convert('RGB').save(os.path.join(DIST, 'apple-touch-icon.png'))

if __name__ == '__main__':
    cfg = None
    if len(sys.argv) > 1 and os.path.exists(sys.argv[1]): cfg = json.load(open(sys.argv[1]))
    build(cfg)

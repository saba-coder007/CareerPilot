"""Draw the soft Caucasus sunset behind the page titles (vector shapes, crisp at any size).

Run:  python scripts/make_sky.py
It prints the CSS rule. Paste it over the "Soft Caucasus sunset" rule in game/styles.css.
The picture is drawn here from random-but-fixed ridges; nothing is downloaded.
"""

import random
import urllib.parse
from itertools import pairwise

W, H = 1600, 440

def ridge(seed, base, amp, rough, peaks, n=7):
    """Midpoint displacement ridge line plus a few big peaks."""
    rnd = random.Random(seed)
    pts = [(0, base + rnd.uniform(-amp, amp) * .3), (W, base + rnd.uniform(-amp, amp) * .3)]
    d = amp
    for _ in range(n):
        new = []
        for (x1, y1), (x2, y2) in pairwise(pts):
            new.append((x1, y1))
            new.append(((x1 + x2) / 2, (y1 + y2) / 2 + rnd.uniform(-d, d)))
        new.append(pts[-1])
        pts, d = new, d * rough
    out = []
    for x, y in pts:
        for px, height, width in peaks:
            if abs(x - px) < width:
                y -= height * (1 - abs(x - px) / width) ** 1.6
        out.append((x, y))
    return out

def path(pts):
    return "M" + " L".join(f"{x:.0f} {y:.0f}" for x, y in pts) + f" L{W} {H} L0 {H}Z"

def snow(pts, line):
    """Snow above `line`, following the ridge, with a ragged lower edge."""
    rnd = random.Random(7)
    shapes, cur = [], []
    for x, y in pts:
        if y < line:
            cur.append((x, y))
        elif cur:
            shapes.append(cur); cur = []
    if cur:
        shapes.append(cur)
    out = []
    for s in shapes:
        if len(s) < 3:
            continue
        top = " L".join(f"{x:.0f} {y:.0f}" for x, y in s)
        bottom = " L".join(f"{x:.0f} {y + (10 + rnd.uniform(0, 34)) * min(1, (line - y) / 25 + .25):.0f}" for x, y in reversed(s))
        out.append(f"M{top} L{bottom}Z")
    return " ".join(out)

def trees(pts, seed, every=11, size=(14, 26)):
    rnd = random.Random(seed)
    out = []
    for i, (x, y) in enumerate(pts):
        if i % 2 or rnd.random() > .55:
            continue
        h = rnd.uniform(*size); w = h * .3
        out.append(f"M{x:.0f} {y - h:.0f} L{x + w * .7:.0f} {y - h * .45:.0f} L{x + w * .35:.0f} {y - h * .45:.0f} L{x + w:.0f} {y + 4:.0f} L{x - w:.0f} {y + 4:.0f} L{x - w * .35:.0f} {y - h * .45:.0f} L{x - w * .7:.0f} {y - h * .45:.0f}Z")
    return " ".join(out)

far = ridge(1, 250, 40, .55, [(420, 120, 210), (760, 90, 160), (1180, 140, 230), (1450, 70, 150)])
mid = ridge(2, 310, 30, .55, [(250, 60, 200), (900, 70, 240), (1350, 50, 180)])
near = ridge(3, 360, 18, .5, [(600, 30, 260), (1250, 25, 200)])
front = ridge(4, 400, 10, .5, [], n=6)

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dbe9f1"/><stop offset=".5" stop-color="#f7e2cc"/><stop offset=".85" stop-color="#f6c3a2"/></linearGradient>
<radialGradient id="sun" cx="1080" cy="255" r="260" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff6dc"/><stop offset=".18" stop-color="#ffe7bd" stop-opacity=".9"/><stop offset="1" stop-color="#ffe7bd" stop-opacity="0"/></radialGradient>
<linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#b8cbd3"/><stop offset="1" stop-color="#cfd9d6"/></linearGradient>
<linearGradient id="mid" x1="0" y1="0" x2="0" y2="1"><stop offset=".4" stop-color="#93b2ad"/><stop offset="1" stop-color="#b9cdc6"/></linearGradient>
<linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#6e978b"/><stop offset="1" stop-color="#8fb1a5"/></linearGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7ebe0" stop-opacity="0"/><stop offset=".7" stop-color="#f7ebe0" stop-opacity=".7"/><stop offset="1" stop-color="#f7ebe0" stop-opacity="0"/></linearGradient>
</defs>
<rect width="{W}" height="{H}" fill="url(#sky)"/>
<rect width="{W}" height="{H}" fill="url(#sun)"/>
<circle cx="1080" cy="255" r="38" fill="#fff1cf"/>
<path d="{path(far)}" fill="url(#far)"/>
<path d="{snow(far, 205)}" fill="#ffffff" opacity=".85"/>
<rect y="200" width="{W}" height="110" fill="url(#haze)"/>
<path d="{path(mid)}" fill="url(#mid)"/>
<rect y="280" width="{W}" height="80" fill="url(#haze)" opacity=".6"/>
<path d="{path(near)}" fill="url(#near)"/>
<path d="{trees(near, 5)}" fill="#5d877b"/>
<path d="{path(front)}" fill="#4f7b6f"/>
<path d="{trees(front, 6, size=(18, 34))}" fill="#44705f"/>
</svg>'''
svg = " ".join(svg.split())
uri = "data:image/svg+xml," + urllib.parse.quote(svg, safe=":/=\" ,.()-#").replace("#", "%23")
css = f'''/* Soft Caucasus sunset at the top of every page except the game (vector, drawn here, no downloads). */
body {{ position:relative }}
body:not(:has(main.game))::before {{
  content:""; position:absolute; z-index:-1; left:0; right:0; top:var(--nav); height:320px; pointer-events:none; opacity:.55;
  background:url('{uri}') center bottom / cover no-repeat;
  -webkit-mask-image:linear-gradient(black 78%, transparent); mask-image:linear-gradient(black 78%, transparent);
}}'''
print(css)

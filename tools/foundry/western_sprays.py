#!/usr/bin/env python3
"""Paints the western leaf, needle, flower and cactus atlases (no photographs needed): usage western_sprays.py OUT_DIR [names]
Each is a 2x2 atlas growing from the bottom centre of its cell, like the scanned ones: <name>-<size>-c.webp colour, -n.webp R normal x, G alpha, B normal y."""
import sys, math, random, cairocffi as cairo, cv2, numpy as np
OUT = sys.argv[1]; ONLY = sys.argv[2:]; S = 512
class Cell:
    def __init__(s, seed):
        s.r = random.Random(seed); mk = lambda: cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); s.c, s.n = mk(), mk(); s.C, s.N = cairo.Context(s.c), cairo.Context(s.n)
        for q in (s.C, s.N): q.set_line_cap(cairo.LINE_CAP_ROUND); q.set_line_join(cairo.LINE_JOIN_ROUND)
    def both(s, path, col, nrm, a=1):
        path(s.C); s.C.set_source_rgba(*[max(0, min(1, v)) for v in col], a); s.C.fill(); path(s.N); s.N.set_source_rgba(.5 + nrm[0] * .5, 0, .5 + nrm[1] * .5, a); s.N.fill()
    def blade(s, x0, y0, x1, y1, w, col, bend=0, tip=.05, mid=None, base=.3, ridge=.5, peak=.35):
        """a tapering leaf from base to tip, lit as a shallow V: left half and right half lean apart"""
        dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L; n = 12; P = []
        for i in range(n + 1):
            t = i / n; b = bend * L * math.sin(t * math.pi / 2) ** 2 * t; cx, cy = x0 + dx * t + nx * b, y0 + dy * t + ny * b
            k = (base + (1 - base) * min(1, t / peak)) if t < peak else (tip + (1 - tip) * (1 - ((t - peak) / (1 - peak)) ** 1.7)); P.append((cx, cy, w * .5 * k))
        for side in (-1, 1):
            def path(q, side=side):
                q.move_to(P[0][0], P[0][1])
                for cx, cy, k in P: q.line_to(cx, cy)
                for cx, cy, k in reversed(P): q.line_to(cx + nx * k * side, cy + ny * k * side)
                q.close_path()
            sh = 1.1 if side * nx - ny * side * .6 > 0 else .82
            s.both(path, [v * sh for v in col], (nx * side * ridge, -ny * side * ridge))
        if mid:
            q = s.C; q.move_to(*P[0][:2]); [q.line_to(a, b) for a, b, _ in P[:-1]]; q.set_source_rgba(*mid, .7); q.set_line_width(max(1, w * .1)); q.stroke()
    def line(s, pts, w0, w1, col, nrm=(0, .2)):
        for i in range(len(pts) - 1):
            t = i / max(1, len(pts) - 2); w = w0 + (w1 - w0) * t
            for q, c in ((s.C, col), (s.N, (.5 + nrm[0] * .5, 0, .5 + nrm[1] * .5))): q.move_to(*pts[i]); q.line_to(*pts[i + 1]); q.set_line_width(w); q.set_source_rgba(*c[:3], 1); q.stroke()
    def dot(s, x, y, rx, ry, a, col, nrm=(0, 0)):
        def path(q): q.save(); q.translate(x, y); q.rotate(a); q.scale(rx, ry); q.arc(0, 0, 1, 0, 6.2832); q.restore()
        s.both(path, col, nrm)
def jit(r, c, k=.12): v = 1 + (r.random() - .5) * 2 * k; return [c[0] * v * (1 + (r.random() - .5) * k), c[1] * v, c[2] * v * (1 + (r.random() - .5) * k)]
def grassy(s, n, w, lo, hi, col, spread, bend, tan=.12, x0=None):
    r = s.r; x0 = S / 2 if x0 is None else x0
    for i in range(n): x = x0 + r.gauss(0, 26); a = r.gauss(0, spread); L = S * r.uniform(lo, hi); c = jit(r, (.55, .46, .24) if r.random() < tan else col, .2); s.blade(x, S + 2, x + math.sin(a) * L, S - math.cos(a) * L, w * r.uniform(.7, 1.25), c, bend=math.copysign(bend, a) * r.uniform(.2, 1.3), base=.8, mid=[v * 1.3 for v in c])
# ---- needles ----
def ponderosa(s):                 # three long needles to a bundle, a loose bottle brush at the end of an orange-grey twig
    r = s.r; cx = S / 2; a0 = r.uniform(-.15, .15); pts = [(cx + math.sin(a0) * S * .62 * t + 10 * math.sin(t * 5), S - S * .62 * t) for t in [i / 10 for i in range(11)]]; s.line(pts, 13, 8, (.36, .25, .16))
    for b in range(3): q = pts[4 + b * 2]; a = a0 + (1 if b % 2 else -1) * r.uniform(.5, .85); e = (q[0] + math.sin(a) * 90, q[1] - math.cos(a) * 90); s.line([q, e], 7, 5, (.36, .26, .17)); pts.append(e)
    for k in range(620):
        i = r.randrange(4, len(pts)); x, y = pts[i]; tip = i > 10; x += r.uniform(-8, 8); y += r.uniform(-14, 14); a = a0 * .5 + (pts[i][0] - cx) * .006 + r.gauss(0, .95 if i < 9 else .62); L = S * r.uniform(.2, .34)
        s.blade(x, y, x + math.sin(a) * L, y - math.cos(a) * L * .95, 3.6, jit(r, (.24, .38, .13) if r.random() > .07 else (.5, .38, .16), .24), bend=math.copysign(.12, a) * r.random(), base=.8, tip=.3)
def lodge(s):                     # short twisted needles packed along every twig
    r = s.r
    def tw(x, y, a, L, d):
        n = 12; pts = [(x + math.sin(a) * L * i / n, y - math.cos(a) * L * i / n - (6 * math.sin(i / n * 3) if d else 0)) for i in range(n + 1)]; s.line(pts, 7 - 2.4 * d, 3 - d * .7, (.35, .27, .2))
        if d < 2: [tw(*pts[i], a + (1 if i % 2 else -1) * r.uniform(.5, .85), L * (.52 if d == 0 else .4) * (1.2 - i / n * .65), d + 1) for i in range(3 if d == 0 else 4, n, 1 if d == 0 else 3)]
        for i in range(2 if d else 5, n + 1):
            for q in range(8 if d else 5): aa = a + r.gauss(0, .75); l = r.uniform(26, 44); X, Y = pts[i]; s.blade(X, Y, X + math.sin(aa) * l, Y - math.cos(aa) * l, 3.1, jit(r, (.22, .36, .14), .24), base=.8, bend=r.uniform(-.1, .1))
    tw(S / 2, S, r.uniform(-.05, .05), S * .84, 0)
def cedar(s):                     # flat lacy fronds of overlapping scales
    r = s.r
    def fr(x, y, a, L, d):
        n = 16 if d == 0 else 11; pts = [(x + math.sin(a + .12 * math.sin(i * .4)) * L * i / n, y - math.cos(a) * L * i / n + (i / n) ** 2 * L * .08) for i in range(n + 1)]
        c = (.33, .23, .14) if d == 0 else (.2, .37, .1); s.line(pts, 8 if d == 0 else 6.5 - d * 1.2, 4 if d == 0 else 3.6, c, (r.uniform(-.2, .2), .2))
        if d < 3:
            for i in range(2, n): q = 1 if i % 2 else -1; fr(*pts[i], a + q * r.uniform(.55, .8), L * (.46 if d == 0 else .42) * (1.15 - .7 * i / n) * r.uniform(.8, 1.15), d + 1)
        if d >= 1:
            for i in range(1, n + 1): X, Y = pts[i]; s.dot(X, Y, 3.6, 5.2, a, jit(r, (.23, .41, .11), .2), (r.uniform(-.4, .4), .2))
    fr(S / 2, S, r.uniform(-.06, .06), S * .9, 0)
def juniper(s):                   # blue-green cords in tight clumps, dusty berries
    r = s.r; cl = []
    for k in range(7): a = (k - 3) * .3 + r.uniform(-.1, .1); L = S * r.uniform(.4, .78); pts = [(S / 2 + math.sin(a) * L * t + 14 * math.sin(t * 6 + k), S - math.cos(a) * L * t) for t in [i / 8 for i in range(9)]]; s.line(pts, 11, 5, (.34, .26, .2)); cl += pts[3:]
    r.shuffle(cl)
    for x, y in cl * 2:
        x += r.gauss(0, 20); y += r.gauss(0, 20)
        for i in range(17): a = r.gauss(0, .85) + (x - S / 2) * .004; L = r.uniform(24, 58); p = [(x, y), (x + math.sin(a) * L * .5, y - math.cos(a) * L * .5), (x + math.sin(a + .2) * L, y - math.cos(a + .2) * L)]; s.line(p, 6, 3.6, jit(r, (.27, .38, .24), .22), (math.sin(a) * .6, .2))
    for _ in range(26): x, y = r.choice(cl); s.dot(x + r.gauss(0, 34), y + r.gauss(0, 30), 5.5, 5.5, 0, jit(r, (.42, .47, .58), .12), (0, .2))
def larch(s):                     # soft tufts along bare twigs, like green fireworks
    r = s.r
    def tw(x, y, a, L, d):
        n = 13; pts = [(x + math.sin(a) * L * i / n, y - math.cos(a) * L * i / n + (i / n) ** 2 * L * .1) for i in range(n + 1)]; s.line(pts, 6 - 2 * d, 2.6, (.38, .3, .2))
        if d < 1: [tw(*pts[i], a + (1 if i % 2 else -1) * r.uniform(.6, 1.0), L * .56 * (1.15 - i / n * .62), d + 1) for i in range(2, n)]
        for i in range(1, n + 1):
            for q in range(13): aa = r.random() * 6.283; l = r.uniform(15, 27); X, Y = pts[i]; s.blade(X, Y, X + math.sin(aa) * l, Y - math.cos(aa) * l, 2.6, jit(r, (.36, .52, .16), .18), base=.8)
    tw(S / 2, S, r.uniform(-.05, .05), S * .84, 0)
# ---- broad leaves ----
def leafy(s, leaf, n0=11, col=(.3, .46, .15), twig=(.45, .42, .34), L0=.82, sub=.55, ang=(.55, .95), every=1, depth=1):
    r = s.r
    def tw(x, y, a, L, d):
        n = n0; pts = [(x + math.sin(a) * L * i / n + 5 * math.sin(i * .9 + d), y - math.cos(a) * L * i / n) for i in range(n + 1)]; s.line(pts, 7 - 2.2 * d, 2.4, twig)
        if d < depth: [tw(*pts[i], a + (1 if i % 2 else -1) * r.uniform(*ang), L * sub * (1.15 - i / n * .6), d + 1) for i in range(2, n)]
        for i in range(2 if d else 5, n + 1, every): leaf(r, *pts[i], a, i, d)
    tw(S / 2, S, r.uniform(-.08, .08), S * L0, 0)
def aspen(s):                     # round leaves dangling on long flat stalks
    def lf(r, X, Y, a, i, d):
        for q in (-1, 1):
            if r.random() < .12: continue
            aa = a + q * r.uniform(.6, 1.5) + r.uniform(-.3, .3); l = r.uniform(16, 30); x, y = X + math.sin(aa) * l, Y - math.cos(aa) * l + 6; s.line([(X, Y), (x, y)], 2, 1.6, (.5, .55, .3)); R = r.uniform(15, 22); c = jit(r, (.33, .5, .17), .2); k = r.uniform(.7, 1); n = (r.uniform(-.5, .5), r.uniform(-.3, .5))
            s.dot(x, y + R * .5, R * k, R, r.uniform(-.4, .4), [v * .72 for v in c], n); s.dot(x, y + R * .5, R * k * .9, R * .9, r.uniform(-.4, .4), c, n); s.line([(x, y), (x, y + R * 1.3)], 1.6, 1, [v * 1.35 for v in c], n)
    leafy(s, lf, 11, twig=(.55, .53, .44))
def willow(s):                    # narrow grey-green leaves, for willow, cottonwood shoots and mountain mahogany
    def lf(r, X, Y, a, i, d):
        for q in (-1, 1): aa = a + q * r.uniform(.4, 1.0); l = r.uniform(34, 58); s.blade(X, Y, X + math.sin(aa) * l, Y - math.cos(aa) * l, 11, jit(r, (.32, .44, .2), .2), bend=q * .12, base=.25, tip=.04, peak=.4, mid=(.5, .6, .35))
    leafy(s, lf, 12, twig=(.5, .33, .2), ang=(.35, .7))
def manzanita(s):                 # stiff oval leaves held upright on mahogany-red twigs
    def lf(r, X, Y, a, i, d):
        for q in (-1, 1, 0): aa = a * .5 + q * r.uniform(.35, .9) + r.uniform(-.2, .2); l = r.uniform(28, 42); s.blade(X, Y, X + math.sin(aa) * l, Y - math.cos(aa) * l, 21, jit(r, (.34, .44, .24), .16), base=.35, tip=.25, peak=.5, mid=(.5, .56, .36))
    leafy(s, lf, 10, twig=(.42, .14, .08), ang=(.45, .85))
# ---- desert and steppe shrubs ----
def sage(s):                      # silver wedge leaves crowded on grey sticks, flower wands above
    r = s.r
    for k in range(9):
        a = (k - 4) * .2 + r.uniform(-.08, .08); L = S * r.uniform(.45, .8); n = 12; pts = [(S / 2 + math.sin(a) * L * i / n + 9 * math.sin(i * .8 + k), S - math.cos(a) * L * i / n) for i in range(n + 1)]; s.line(pts, 10, 3, (.44, .39, .33))
        for i in range(4, n + 1):
            for q in range(17): X, Y = pts[i]; X += r.gauss(0, 14); Y += r.gauss(0, 13); aa = a + r.gauss(0, 1.0); l = r.uniform(13, 25); s.blade(X, Y, X + math.sin(aa) * l, Y - math.cos(aa) * l, 6.5, jit(r, (.50, .54, .42), .16), base=.35, tip=.6, peak=.85)
    for k in range(7):
        a = r.uniform(-.5, .5); x0, y0 = S / 2 + math.sin(a) * S * .5, S - math.cos(a) * S * .55; L = S * r.uniform(.2, .38); s.line([(x0, y0), (x0 + a * L * .5, y0 - L)], 2.6, 1.6, (.56, .52, .4)); [s.dot(x0 + a * L * .5 * t + r.gauss(0, 5), y0 - L * t, 2.8, 4.4, 0, jit(r, (.58, .55, .38), .12), (r.uniform(-.4, .4), .1)) for t in [i / 26 for i in range(4, 27)]]
def creosote(s):                  # thin grey wands, tiny waxy paired leaves, a few yellow flowers
    r = s.r
    for k in range(13):
        a = (k - 6) * .13 + r.uniform(-.06, .06); L = S * r.uniform(.62, .95); n = 16; pts = [(S / 2 + math.sin(a) * L * i / n + 10 * math.sin(i * .5 + k), S - math.cos(a) * L * i / n) for i in range(n + 1)]; s.line(pts, 7, 2, (.36, .33, .29))
        for i in range(5, n + 1):
            for q in (-1, 1):
                b = a + q * r.uniform(.4, .9); l = r.uniform(28, 60) * (1.1 - i / n * .5); X, Y = pts[i]; e = (X + math.sin(b) * l, Y - math.cos(b) * l); s.line([(X, Y), e], 2.4, 1.6, (.38, .35, .28))
                for t in (.35, .55, .75, .95):
                    for w in (-1, 1): x, y = X + (e[0] - X) * t, Y + (e[1] - Y) * t; aa = b + w * .75; s.blade(x, y, x + math.sin(aa) * 13, y - math.cos(aa) * 13, 6.5, jit(r, (.36, .42, .14), .2), base=.4, tip=.2, peak=.5)
                if r.random() < .08: s.dot(*e, 6, 6, 0, (.9, .76, .12), (0, .2))
def chamise(s):                   # bundles of needle leaves up dark stems, last year's flowers rusty on top
    r = s.r
    for k in range(11):
        a = (k - 5) * .15 + r.uniform(-.06, .06); L = S * r.uniform(.6, .93); n = 18; pts = [(S / 2 + math.sin(a) * L * i / n + 7 * math.sin(i * .6 + k), S - math.cos(a) * L * i / n) for i in range(n + 1)]; s.line(pts, 8, 2.4, (.33, .22, .16)); rust = r.random() < .5
        for i in range(4, n + 1):
            for q in range(11): X, Y = pts[i]; Y += r.uniform(-9, 9); aa = a + r.gauss(0, .85); l = r.uniform(13, 27); top = i / n > .8 and rust; s.blade(X, Y, X + math.sin(aa) * l, Y - math.cos(aa) * l, 3.4, jit(r, (.5, .34, .2) if top else (.24, .33, .13), .2), base=.8)
def yucca(s, k=0):                # stiff bayonets in a rosette: 0 Joshua tree head, 1 Mojave and soaptree yucca, 2 agave, 3 sotol
    r = s.r; cx = S / 2; n, w, lo, hi, sp, col = [(74, 15, .4, .62, 1.25, (.29, .38, .2)), (58, 15, .6, .93, 1.0, (.38, .44, .24)), (27, 52, .5, .78, 1.0, (.42, .5, .42)), (120, 7, .6, .9, 1.15, (.42, .5, .34))][k]; base = S * (.72 if k == 0 else .97)
    if k == 0: s.line([(cx, S), (cx, base)], 60, 56, (.36, .3, .22))
    L = sorted([r.gauss(0, 1) for _ in range(n)], key=lambda v: -abs(v))
    if k == 0:
        for i in range(34): a = math.copysign(r.uniform(1.7, 2.6), r.random() - .5); l = S * r.uniform(.16, .26); s.blade(cx + math.copysign(20, a), base + 20, cx + math.sin(a) * l, base - math.cos(a) * l, 14, jit(r, (.5, .42, .3), .14), base=.9, tip=.03, peak=.15)      # last year's leaves, folded down
    for v in L:
        a = max(-1.75, min(1.75, v * sp * .72)); l = S * r.uniform(lo, hi) * (1 - .18 * abs(a)); c = jit(r, col, .13); s.blade(cx + math.sin(a) * 8, base, cx + math.sin(a) * l, base - math.cos(a) * l, w, c, bend=math.copysign(.05, a), base=.85, tip=.02, peak=.18, ridge=.8, mid=[v * 1.2 for v in c])
        if k == 2: s.line([(cx + math.sin(a) * l * .93, base - math.cos(a) * l * .93), (cx + math.sin(a) * l, base - math.cos(a) * l)], 5, 2, (.25, .15, .1))
        if k == 1 and r.random() < .3: x, y = cx + math.sin(a) * l * .6, base - math.cos(a) * l * .6; s.line([(x, y), (x + r.uniform(-24, 24), y + 18)], 1.6, 1, (.8, .78, .68))
# ---- wildflowers, one kind in each cell ----
def spike(s, n, col, tip, leaf, h=(.55, .9), sz=8, wd=17, gap=8):
    r = s.r
    for k in range(n):
        x = S / 2 + (k - (n - 1) / 2) * 58 + r.uniform(-12, 12); y0 = S * (1 - r.uniform(*h)); x0 = S / 2 + (k - (n - 1) / 2) * 20; s.line([(x0, S), (x, y0)], 6, 4, (.3, .44, .2)); m = int(S * .3 / gap)
        for i in range(m, -1, -1):
            t = i / m; y = y0 + i * gap; c = [col[j] * t + tip[j] * (1 - t) for j in range(3)]; w = wd * (.35 + .65 * t)
            for q in range(4): s.dot(x + (x0 - x) * (i * gap) / (S - y0) + r.uniform(-w, w), y, sz * (.55 + .45 * t), sz * .8, r.uniform(-.5, .5), jit(r, c, .14), (r.uniform(-.5, .5), r.uniform(-.2, .4)))
    leaf(r)
def wildfl(s, k):
    r = s.r; cx = S / 2
    if k == 0:                    # lupine: palm-shaped leaves, blue-violet spikes
        def lf(r):
            for i in range(15):
                x, y = cx + r.uniform(-165, 165), S * r.uniform(.62, .9); s.line([(cx + (x - cx) * .3, S), (x, y)], 3, 2.4, (.35, .48, .24))
                for q in range(8): a = (q - 3.5) * .72; s.blade(x, y, x + math.sin(a) * 38, y - math.cos(a) * 34, 11, jit(r, (.34, .48, .27), .12), base=.3, peak=.6, tip=.2)
        spike(s, 5, (.36, .3, .74), (.62, .58, .86), lf)
    elif k == 1:                  # paintbrush: ragged scarlet bracts
        grassy(s, 26, 11, .3, .6, (.34, .42, .22), .4, .1, 0)
        for j in range(7):
            x, y = cx + (j - 3) * 48 + r.uniform(-10, 10), S * r.uniform(.2, .45); s.line([(cx + (j - 3) * 15, S), (x, y + 60)], 5, 4, (.36, .4, .22))
            for i in range(30): t = i / 30; a = r.gauss(0, .55); L = r.uniform(30, 52); yy = y + 85 * (1 - t); s.blade(x + r.uniform(-8, 8), yy, x + math.sin(a) * L, yy - math.cos(a) * L, 9, jit(r, (.8, .17, .09) if t > .25 else (.55, .3, .14), .14), base=.6, tip=.4, peak=.6)
    elif k == 2:                  # arrowleaf balsamroot and mule's ears
        for i in range(17): a = r.gauss(0, .7); L = S * r.uniform(.35, .62); x, y = cx + math.sin(a) * L * .4, S - math.cos(a) * L * .4; s.line([(cx, S), (x, y)], 6, 5, (.42, .5, .3)); s.blade(x, y, cx + math.sin(a) * L, S - math.cos(a) * L, 70, jit(r, (.4, .5, .34), .12), base=.75, tip=.02, peak=.2, mid=(.6, .66, .5))
        for j in range(5):
            x, y = cx + (j - 2) * 82 + r.uniform(-14, 14), S * r.uniform(.13, .36); s.line([(cx + (j - 2) * 14, S), (x, y)], 6, 5, (.45, .52, .3))
            for i in range(15): a = i / 15 * 6.283; s.blade(x, y, x + math.sin(a) * 43, y - math.cos(a) * 36, 15, jit(r, (.93, .74, .1), .07), base=.6, tip=.3, peak=.6)
            s.dot(x, y, 14, 12, 0, (.55, .36, .08), (0, .2)); [s.dot(x + r.gauss(0, 6), y + r.gauss(0, 5), 2.4, 2.4, 0, (.8, .58, .14)) for _ in range(22)]
    else:                         # beargrass: a cream torch over a tussock
        grassy(s, 74, 5, .28, .52, (.42, .5, .24), .75, .35, .12)
        for j in range(3):
            x, y = cx + (j - 1) * 92 + r.uniform(-10, 10), S * r.uniform(.05, .2); s.line([(cx + (j - 1) * 14, S), (x, y + 60)], 8, 6, (.5, .56, .32))
            for i in range(420): t = r.random(); w = 33 * math.sin(min(1, .12 + t * 1.05) * 2.6); q = r.uniform(-1, 1); s.dot(x + q * w, y + 125 * t, 4, 4, 0, jit(r, (.93, .9, .78), .05), (q * .8, .3))
def wildfl2(s, k):
    r = s.r; cx = S / 2
    if k == 0:                    # blue columbine
        for i in range(24): x, y = cx + r.uniform(-150, 150), S * r.uniform(.6, .92); [s.dot(x + math.sin(a) * 13, y - math.cos(a) * 11, 14, 11, a, jit(r, (.34, .47, .32), .12), (r.uniform(-.3, .3), .2)) for a in (-1.1, 0, 1.1)]; s.line([(cx + (x - cx) * .3, S), (x, y)], 2.4, 2, (.4, .46, .28))
        for j in range(5):
            x, y = cx + (j - 2) * 84 + r.uniform(-12, 12), S * r.uniform(.12, .42); s.line([(cx + (j - 2) * 12, S), (x, y)], 4, 3, (.42, .42, .28))
            for i in range(5): a = i / 5 * 6.283 + .3; s.blade(x, y, x + math.sin(a) * 46, y - math.cos(a) * 42, 25, jit(r, (.45, .5, .84), .06), base=.35, tip=.06, peak=.5)
            for i in range(5): a = i / 5 * 6.283 + .93; s.blade(x, y, x + math.sin(a) * 27, y - math.cos(a) * 25, 22, (.95, .94, .92), base=.6, tip=.6, peak=.6)
            [s.dot(x + r.gauss(0, 4), y + r.gauss(0, 4), 2.6, 2.6, 0, (.9, .8, .25)) for _ in range(16)]
    elif k == 1:                  # penstemon: tubes in tiers
        grassy(s, 20, 15, .3, .5, (.3, .44, .24), .45, .1, 0)
        for j in range(5):
            x = cx + (j - 2) * 72 + r.uniform(-10, 10); y0 = S * r.uniform(.1, .25); s.line([(cx + (j - 2) * 14, S), (x, y0)], 5, 4, (.38, .42, .26))
            for i in range(9):
                for q in (-1, 1): y = y0 + 12 + i * 21; a = q * r.uniform(1.0, 1.5); l = 26 + i * 1.4; X = x + (cx + (j - 2) * 14 - x) * (y - y0) / (S - y0); s.blade(X, y, X + math.sin(a) * l, y - math.cos(a) * l, 15, jit(r, (.62, .28, .7) if j % 2 else (.4, .36, .8), .1), base=.4, tip=.75, peak=.85)
    elif k == 2:                  # California poppy, desert dandelion
        grassy(s, 60, 4, .2, .42, (.44, .52, .36), .7, .3, .05)
        for j in range(11):
            a = (j - 5) * .15; L = S * r.uniform(.42, .8); x, y = cx + math.sin(a) * L, S - math.cos(a) * L; s.line([(cx, S), (x, y)], 3.4, 2.6, (.46, .54, .34))
            for q in (-1.0, -.35, .35, 1.0): s.blade(x, y + 5, x + math.sin(q) * 34, y - math.cos(q) * 34, 33, jit(r, (.95, .5, .06), .06), base=.35, tip=.75, peak=.8)
    else:                         # fireweed
        def lf(r):
            for i in range(60): x, y = cx + r.uniform(-120, 120), S * r.uniform(.5, .97); q = 1 if x > cx else -1; a = q * r.uniform(.7, 1.2); s.blade(x, y, x + math.sin(a) * 52, y - math.cos(a) * 52, 9, jit(r, (.3, .45, .2), .14), base=.4, tip=.05, peak=.4)
        spike(s, 5, (.82, .27, .6), (.6, .2, .42), lf, (.7, .97), 9.5, 21, 9)
def moss(s):                      # pale green beard lichen; hangs down, so it is painted growing 'up'
    r = s.r
    for k in range(110):
        x = S / 2 + r.gauss(0, 40); y = S - r.random() * 22; L = S * r.uniform(.25, .8) * (1 - abs(x - S / 2) / 160); a = r.uniform(-.12, .12); pts = [(x, y)]; v = r.uniform(.8, 1.15); w = 0
        for i in range(22): w += r.uniform(-.5, .5); w *= .8; a = a * .9 + w * .12 - (x - S / 2) * .0016; x += math.sin(a) * L / 22 * 1.5; y -= L / 22; pts.append((x, y))
        s.line(pts, 3.2, 1.3, (.55 * v, .63 * v, .4 * v), (r.uniform(-.6, .6), 0))
        for i in range(2, 22): q = r.choice((-1, 1)); X, Y = pts[i]; s.line([(X, Y), (X + q * r.uniform(5, 15), Y - r.uniform(2, 14)), (X + q * r.uniform(5, 18), Y - r.uniform(14, 24))], 1.9, 1, (.6 * v, .68 * v, .44 * v), (q * .5, 0))
J = dict(ponderosa=ponderosa, lodge=lodge, cedar=cedar, juniper=juniper, larch=larch, aspen=aspen, willow=willow, manzanita=manzanita, sage=sage, creosote=creosote, chamise=chamise, yucca=yucca, wildfl=wildfl, wildfl2=wildfl2, moss=moss)
def arr(sf): return np.frombuffer(sf.get_data(), np.uint8).reshape(S, S, 4).copy()
def bleed(c, a):
    q = c.astype(np.float32) * a[..., None]; w = a.astype(np.float32); out = c.astype(np.float32); done = a > .5; out[~done] = 0; acc, aw = q, w
    for k in (3, 9, 27, 81, 161): b = cv2.blur(q, (k, k)); bw = cv2.blur(w, (k, k)); m = (~done) & (bw > 1e-3); out[m] = b[m] / bw[m][:, None]; done |= m
    out[~done] = q.sum((0, 1)) / max(1, w.sum()); return out.clip(0, 255).astype(np.uint8)
for name, f in J.items():
    if ONLY and name not in ONLY: continue
    col = np.zeros((1024, 1024, 3), np.uint8); nrm = np.zeros((1024, 1024, 3), np.uint8)
    for k in range(4):
        s = Cell(hash(name) % 1 + k * 17 + sum(map(ord, name))); f(s, k) if name in ('yucca', 'wildfl', 'wildfl2') else f(s); c, n = arr(s.c), arr(s.n); a = c[..., 3] / 255.; un = lambda q: (q[..., :3].astype(np.float32) / np.maximum(a, .02)[..., None]).clip(0, 255)
        C = bleed(un(c), a); N = un(n); N[..., 1] = a * 255; bad = a < .05; N[bad, 0] = N[bad, 2] = 128; y, x = (k // 2) * 512, (k % 2) * 512
        N[:2, :, 1] = 0; N[:, :2, 1] = 0; N[:, -2:, 1] = 0; col[y:y + 512, x:x + 512] = C; nrm[y:y + 512, x:x + 512] = N.astype(np.uint8)
    for z in (1024, 512): q = (lambda i: cv2.resize(i, (z, z), interpolation=cv2.INTER_AREA) if z < 1024 else i); cv2.imwrite(f'{OUT}/{name}-{z}-c.webp', q(col), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{OUT}/{name}-{z}-n.webp', q(nrm), [cv2.IMWRITE_WEBP_QUALITY, 86])
    print(name)

"""Foundry, the western ground: sand, stony trail, bare granite and pine duff, plus two barks and the boulder atlas, from CC0 Poly Haven scans.
usage: western_floor.py <scans> <gen out> <tex out>
sand, rocky and slab are written in neutral grey (mean 0.5): the game multiplies them by the real colour of the ground, read from aerial photos along the trail."""
import sys, os, random, math, importlib.util
import cv2, numpy as np
SCAN, OUT, TEX = sys.argv[1:4]
def T(n, k, s=1024): im = cv2.imread(f'{SCAN}/t/{n}_{k}.img', cv2.IMREAD_COLOR if k != 'Displacement' else 0); return cv2.resize(im, (s, s), interpolation=cv2.INTER_AREA)
def write(key, c, n, h, sizes=(1024, 512)):
    h = (h - np.percentile(h, 1)) / (np.percentile(h, 99) - np.percentile(h, 1) + 1e-6); pk = np.dstack([h.clip(0, 1) * 255, n[..., 1] * 127.5 + 127.5, n[..., 0] * 127.5 + 127.5]).clip(0, 255).astype(np.uint8); c = c.clip(0, 255).astype(np.uint8)
    for s in sizes: cv2.imwrite(f'{OUT}/{key}-{s}-c.webp', cv2.resize(c, (s, s), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{OUT}/{key}-{s}-n.webp', cv2.resize(pk, (s, s), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
    print(key, c.reshape(-1, 3).mean(0).round())
def flat(c, sig=180):                    # take out the big light and dark patches so the repeat does not show
    f = c.astype(np.float32); b = cv2.GaussianBlur(np.tile(f, (3, 3, 1)), (0, 0), sig)[1024:2048, 1024:2048]; return f / np.maximum(b, 1) * f.reshape(-1, 3).mean(0)
def neutral(key, name, sat=.22, contrast=1.0, mean=128):
    c = flat(T(name, 'Diffuse')); ao = T(name, 'arm')[..., 2:3].astype(np.float32) / 255; c = c * (.5 + .5 * ao); g = c.mean(2, keepdims=True); m = c.reshape(-1, 3).mean(0); c = c / m * m.mean(); g = c.mean(2, keepdims=True); c = g + (c - g) * sat; c = (c / c.mean() - 1) * contrast + 1
    write(key, c * mean, T(name, 'nor_gl')[..., ::-1].astype(np.float32) / 127.5 - 1, T(name, 'Displacement').astype(np.float32))
def duff(key='duff', seed=5):
    r = random.Random(seed); W = 1024; c = flat(T('forrest_ground_03', 'Diffuse')) * np.array([.62, .66, .7], np.float32); H = cv2.GaussianBlur(T('forrest_ground_03', 'Displacement').astype(np.float32) / 255, (0, 0), 2) * .4; n0 = T('forrest_ground_03', 'nor_gl')[..., ::-1].astype(np.float32) / 127.5 - 1
    for i in range(9000):                # pine needles, two or three to a bundle, newest and brightest on top
        z = i / 9000; x, y = r.random() * W, r.random() * W; a = r.random() * 6.283; L = r.uniform(34, 95); v = (.45 + .6 * z) * r.uniform(.7, 1.2); col = r.choice([(58, 98, 158), (46, 82, 138), (70, 112, 160), (40, 66, 104), (80, 118, 146)]); k = r.randint(2, 3)
        for q in range(k):
            b = a + (q - 1) * r.uniform(.05, .16); bend = r.uniform(-.25, .25); P = []
            for t in np.linspace(0, 1, 6): P.append((x + math.cos(b + bend * t) * L * t, y + math.sin(b + bend * t) * L * t))
            for ox in (0, -W, W):
                for oy in (0, -W, W):
                    if P[0][0] + ox < -100 or P[0][0] + ox > W + 100 or P[0][1] + oy < -100 or P[0][1] + oy > W + 100: continue
                    q2 = np.array([[(u + ox) * 16, (w + oy) * 16] for u, w in P], np.int32)
                    if i % 3 == 0: cv2.polylines(c, [q2 + 24], False, (18, 26, 34), 2, cv2.LINE_AA, 4)
                    cv2.polylines(c, [q2], False, tuple(u * v for u in col), 2 if r.random() < .5 else 1, cv2.LINE_AA, 4); cv2.polylines(H, [q2], False, .35 + .6 * z, 2, cv2.LINE_AA, 4)
    for i in range(130):                 # bark flakes and cone scales
        x, y = r.random() * W, r.random() * W; a = r.uniform(4, 13); col = r.choice([(40, 60, 92), (52, 74, 108), (30, 42, 62)])
        for ox in (0, -W, W):
            for oy in (0, -W, W): cv2.ellipse(c, (int(x + ox), int(y + oy)), (int(a), int(a * r.uniform(.4, .8))), r.random() * 360, 0, 360, col, -1, cv2.LINE_AA)
    h = cv2.GaussianBlur(np.tile(H, (3, 3)), (0, 0), 1.1)[1024:2048, 1024:2048]; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.4; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2.4; l = np.sqrt(dx * dx + dy * dy + 1); write(key, c * .8, np.dstack([-dx / l, dy / l, 1 / l]), h * 255)
def bark(key, name, gain, sat):
    c = T(name, 'Diffuse').astype(np.float32); ao = T(name, 'arm')[..., 2:3].astype(np.float32) / 255; g = c.mean(2, keepdims=True); c = (g + (c - g) * sat) * np.array(gain[::-1], np.float32) * (.5 + .5 * ao)
    for s in (1024, 512): cv2.imwrite(f'{TEX}/{key}-{s}-c.jpg', cv2.resize(c.clip(0, 255).astype(np.uint8), (s, s), interpolation=cv2.INTER_AREA), [1, 84]); cv2.imwrite(f'{TEX}/{key}-{s}-n.jpg', cv2.resize(T(name, 'nor_gl'), (s, s), interpolation=cv2.INTER_AREA), [1, 86])
    print(key, c.reshape(-1, 3).mean(0).round())
def boulders():
    M = ['namaqualand_boulder_05', 'namaqualand_boulder_03', 'namaqualand_boulder_06', 'boulder_01']; C, N = [], []
    for m in M:
        c = cv2.imread(f'{SCAN}/m/{m}/textures/{m}_diff_1k.jpg').astype(np.float32); ao = cv2.resize(cv2.imread(f'{SCAN}/m/{m}/textures/{m}_arm_1k.jpg'), (c.shape[1], c.shape[0]))[..., 2:3] / 255.; c = c * (.45 + .55 * ao); k = c.reshape(-1, 3)[c.max(2).ravel() > 12].mean(0); g = (c / k * k.mean()).mean(2, keepdims=True); c = g + (c / k * k.mean() - g) * .55; c = c / k.mean() * 112
        C.append(cv2.resize(c.clip(0, 255).astype(np.uint8), (512, 512), interpolation=cv2.INTER_AREA)); N.append(cv2.resize(cv2.imread(f'{SCAN}/m/{m}/textures/{m}_nor_gl_1k.jpg'), (512, 512), interpolation=cv2.INTER_AREA))
    q = lambda L: np.vstack([np.hstack(L[:2]), np.hstack(L[2:])])
    for s in (1024, 512): cv2.imwrite(f'{OUT}/grock-{s}-c.webp', cv2.resize(q(C), (s, s), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84]); cv2.imwrite(f'{OUT}/grock-{s}-n.webp', cv2.resize(q(N), (s, s), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
    print('grock')
neutral('sand', 'gravelly_sand', .25, 1.25); neutral('rocky', 'rocky_trail', .3, 1.05); neutral('slab', 'rock_boulder_dry', .3, 1.35); duff()
bark('barkPine', 'pine_bark', (1.12, .98, .86), .95); bark('barkCedar', 'chinese_cedar_bark', (1.25, 1.12, 1.05), .85); boulders()

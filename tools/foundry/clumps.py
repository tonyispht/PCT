"""Clumps of foliage: 30 or so sprigs of an existing spray sheet, laid over each other from dark and deep to bright and near. Trees dressed with these read as
masses of fine leaves instead of a few big ones. usage: clumps.py [names]   (reads and writes assets/gen/<name>-1024-*.webp -> <name>C-*.webp)"""
import sys, math, random, numpy as np, cv2
OUT = 'assets/gen'; S = 512
#        how many sprigs, their size, spread of angles, darkest, tint
J = dict(lodge=(46, .29, 1.35, .42, (1, 1, 1)), juniper=(52, .27, 1.4, .42, (1, 1, 1)), manzanita=(62, .29, 1.4, .42, (1, 1, 1)), oak=(40, .32, 1.4, .45, (1, 1, 1)), aspen=(34, .34, 1.4, .5, (1, 1, 1)), maple=(38, .33, 1.4, .45, (1, 1, 1)), willow=(60, .31, 1.3, .45, (1, 1, 1)), bush=(44, .30, 1.4, .42, (1, 1, 1)))
def bleed(c, a):
    q = c * a[..., None]; w = a.copy(); out = c.copy(); done = a > .5; out[~done] = 0
    for k in (3, 9, 27, 81, 161): b = cv2.blur(q, (k, k)); bw = cv2.blur(w, (k, k)); m = (~done) & (bw > 1e-3); out[m] = b[m] / bw[m][:, None]; done |= m
    out[~done] = q.sum((0, 1)) / max(1, w.sum()); return out
for name in sys.argv[1:] or J:
    n, size, fan, dark, tint = J[name]; c = cv2.imread(f'{OUT}/{name}-1024-c.webp').astype(np.float32); g = cv2.imread(f'{OUT}/{name}-1024-n.webp').astype(np.float32); a = g[..., 1] / 255
    if name == 'lodge':      # its cells are cut off at the top: fray that edge
        rr = np.random.default_rng(3); e = cv2.resize(rr.random((1, 60)).astype(np.float32), (1024, 1), interpolation=cv2.INTER_LINEAR)[0] * 46 + cv2.resize(rr.random((1, 260)).astype(np.float32), (1024, 1), interpolation=cv2.INTER_LINEAR)[0] * 60
        for y0 in (0, S): yy = np.arange(S, dtype=np.float32)[:, None]; a[y0:y0 + S] *= np.clip((yy - e[None]) / 5, 0, 1)
    src = [(c[y:y + S, x:x + S], a[y:y + S, x:x + S], g[y:y + S, x:x + S]) for y in (0, S) for x in (0, S)]; col = np.zeros((1024, 1024, 3), np.uint8); nrm = np.zeros((1024, 1024, 3), np.uint8)
    for k in range(4):
        r = random.Random(k * 31 + sum(map(ord, name))); C = np.zeros((S, S, 3), np.float32); A = np.zeros((S, S), np.float32); NX = np.zeros((S, S), np.float32); NY = np.zeros((S, S), np.float32); L = []
        for i in range(n):
            u = (i + r.random()) / n; t = .12 + math.sqrt(r.random()) * .86; phi = (r.random() * 2 - 1) * fan * (1.05 - .35 * t); L.append((u, t, phi))
        L.sort(key=lambda q: q[0])
        # twigs first
        tw = np.zeros((S, S), np.uint8)
        for u, t, phi in L[::4]:
            x, y = S / 2 + math.sin(phi) * 138 * t, S - 6 - math.cos(phi) * 335 * t; mx, my = S / 2 + math.sin(phi * .5) * 70 * t, S - 6 - math.cos(phi * .5) * 190 * t; P = np.array([[(1 - q) ** 2 * S / 2 + 2 * q * (1 - q) * mx + q * q * x, (1 - q) ** 2 * (S - 2) + 2 * q * (1 - q) * my + q * q * y] for q in np.linspace(0, 1, 12)]); cv2.polylines(tw, [(P * 8).astype(np.int32)], False, 255, 2, cv2.LINE_AA, 3)
        q = tw.astype(np.float32) / 255; C = C * (1 - q[..., None]) + np.float32([26, 36, 48]) * q[..., None]; A = np.maximum(A, q)
        for u, t, phi in L:
            cc, ca, cg = src[r.randrange(4)]; s = size * r.uniform(.72, 1.25) * (1.08 - .2 * t); th = phi + r.uniform(-.75, .75); x, y = S / 2 + math.sin(phi) * 138 * t, S - 8 - math.cos(phi) * 335 * t
            ct, st = math.cos(th) * s, math.sin(th) * s; M = np.float32([[ct, -st, x - ct * S / 2 + st * S], [st, ct, y - st * S / 2 - ct * S]])
            w = cv2.warpAffine(ca, M, (S, S), flags=cv2.INTER_AREA, borderValue=0); pc = cv2.warpAffine(cc * ca[..., None], M, (S, S), flags=cv2.INTER_AREA, borderValue=0); gx = cv2.warpAffine((cg[..., 2] / 127.5 - 1) * ca, M, (S, S), flags=cv2.INTER_AREA); gy = cv2.warpAffine((cg[..., 0] / 127.5 - 1) * ca, M, (S, S), flags=cv2.INTER_AREA)
            w = np.clip(w * 1.25, 0, 1); v = (dark + (1.3 - dark) * u ** .9) * (.72 + .36 * t) * r.uniform(.78, 1.24); tc = np.float32([tint[2] * r.uniform(.9, 1.06), tint[1] * r.uniform(.95, 1.05), tint[0] * r.uniform(.93, 1.09)]); m = np.maximum(w, 1e-3)[..., None]
            C = C * (1 - w[..., None]) + pc / np.maximum(cv2.warpAffine(ca, M, (S, S), flags=cv2.INTER_AREA), 1e-2)[..., None] * v * tc * w[..., None]
            rx, ry = gx * math.cos(th) + gy * math.sin(th), gy * math.cos(th) - gx * math.sin(th); dx = math.sin(phi) * t * .5; dy = math.cos(phi) * t * .35; NX = NX * (1 - w) + (rx * .8 + dx) * w; NY = NY * (1 - w) + (ry * .8 + dy) * w; A = A + (1 - A) * w
        A[:3] = 0; A[:, :3] = 0; A[:, -3:] = 0; y, x = (k // 2) * S, (k % 2) * S; col[y:y + S, x:x + S] = bleed(C.clip(0, 255), A).clip(0, 255); N = nrm[y:y + S, x:x + S]; N[..., 2] = (NX * 127.5 + 127.5).clip(0, 255); N[..., 0] = (NY * 127.5 + 127.5).clip(0, 255); N[..., 1] = A * 255; print(name, k, 'cover', round(float(A.mean()), 3))
    for z in (1024, 512): f = (lambda i: cv2.resize(i, (z, z), interpolation=cv2.INTER_AREA) if z < 1024 else i); cv2.imwrite(f'{OUT}/{name}C-{z}-c.webp', f(col), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{OUT}/{name}C-{z}-n.webp', f(nrm), [cv2.IMWRITE_WEBP_QUALITY, 84])

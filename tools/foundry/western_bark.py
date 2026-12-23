"""Foundry: aspen bark and cactus skin, painted. usage: western_bark.py <tex out>"""
import sys, random, math, cv2, numpy as np
OUT = sys.argv[1]; S = 512; r = random.Random(4); rn = np.random.default_rng(4)
def noise(fx, fy, o=4):
    a = np.zeros((S, S), np.float32); w = 1; t = 0
    for i in range(o): n = rn.random((fy * 2 ** i, fx * 2 ** i)).astype(np.float32); n = np.pad(n, ((0, 1), (0, 1)), 'wrap'); a += w * cv2.resize(n, (S + S // n.shape[1] * 0 + 0, S), interpolation=cv2.INTER_CUBIC); t += w; w *= .5
    return a / t
def save(n, c, h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx * dx + dy * dy + 1); nm = np.dstack([1 / l, dy / l, -dx / l]) * 127.5 + 127.5
    cv2.imwrite(f'{OUT}/{n}-512-c.jpg', c.clip(0, 255).astype(np.uint8), [1, 88]); cv2.imwrite(f'{OUT}/{n}-512-n.jpg', nm.clip(0, 255).astype(np.uint8), [1, 90]); print(n, c.reshape(-1, 3).mean(0).round())
# aspen: greenish white, thin horizontal lines, black eyes where the branches fell off
a = noise(4, 6); b = noise(2, 40); c = np.ones((S, S, 3), np.float32) * np.array([196, 210, 212], np.float32); c *= (.86 + .22 * a + .1 * b)[..., None]; c = c * (1 - .07 * noise(3, 3)[..., None] * np.array([1.2, .5, .9])); h = a * .5
for i in range(70):
    x, y, w = r.random() * S, r.random() * S, r.uniform(10, 46); k = r.uniform(.6, 1.1)
    for ox in (-S, 0, S): cv2.ellipse(c, (int(x + ox), int(y)), (int(w), r.choice([1, 1, 2])), 0, 0, 360, tuple(v * k for v in (112, 124, 128)), -1, cv2.LINE_AA)
for i in range(15):
    x, y = r.random() * S, 20 + r.random() * (S - 40); w = r.uniform(16, 34); hh = w * r.uniform(.45, .7)
    for ox in (-S, 0, S):
        X = int(x + ox); cv2.ellipse(c, (X, int(y - hh * .9)), (int(w * 1.5), int(hh * 1.3)), 0, 200, 340, (58, 66, 70), 3, cv2.LINE_AA); cv2.ellipse(c, (X, int(y)), (int(w), int(hh)), 0, 0, 360, (34, 38, 40), -1, cv2.LINE_AA); cv2.ellipse(c, (X, int(y + 2)), (int(w * .55), int(hh * .5)), 0, 0, 360, (62, 72, 78), -1, cv2.LINE_AA); cv2.ellipse(h, (X, int(y)), (int(w), int(hh)), 0, 0, 360, .1, -1, cv2.LINE_AA)
save('barkAspen', cv2.GaussianBlur(c, (0, 0), .7), cv2.GaussianBlur(h, (0, 0), 1.5), 3.5)
# cactus: pleats running up and down, a row of spine clusters on each ridge
N = 8; X = np.arange(S) / S * N; f = np.abs((X % 1) - .5) * 2; ridge = 1 - f; ridge = np.sqrt(ridge).astype(np.float32); c = np.ones((S, S, 3), np.float32) * np.array([70, 112, 88], np.float32); c *= (.5 + .62 * ridge)[None, :, None] * (.88 + .24 * noise(6, 10))[..., None]; h = np.tile(ridge * .9, (S, 1))
for k in range(N):
    for j in range(20):
        x, y = (k + .5) * S / N, (j + (k % 2) * .5) * S / 20 + r.uniform(-2, 2)
        cv2.circle(c, (int(x), int(y) % S), 4, (150, 190, 200), -1, cv2.LINE_AA)
        for q in range(9):
            t = r.random() * 6.283; L = r.uniform(9, 19)
            for oy in (-S, 0, S): cv2.line(c, (int(x), int(y + oy)), (int(x + math.cos(t) * L), int(y + oy + math.sin(t) * L)), r.choice([(200, 222, 230), (150, 176, 196), (120, 140, 178)]), 1, cv2.LINE_AA)
save('cactus', c, h, 9)

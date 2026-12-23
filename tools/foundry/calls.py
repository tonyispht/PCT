"""Western animal calls worked out from their shape on paper (pitch over time and overtones): marmot, pika, elk, canyon wren, mountain chickadee, varied thrush,
great horned owl, poorwill, and a pond of Pacific treefrogs. usage: calls.py   (writes assets/snd/*.mp3)"""
import numpy as np, subprocess
R = 22050; O = 'assets/snd/'; rg = np.random.default_rng(4)
def save(n, x):
    x = np.asarray(x, float); f = R // 100; x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); x = np.concatenate([np.zeros(400), x / np.abs(x).max() * .8, np.zeros(1500)])
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', O + n + '.mp3'], input=x.astype('<f4').tobytes(), check=True); print(n)
def echo(x, d=(.11, .19, .31), g=(.25, .16, .1)):
    y = np.concatenate([x, np.zeros(int(R * (max(d) + .25)))])
    for a, b in zip(d, g): k = int(a * R); y[k:k + len(x)] += x * b
    return y
def tone(f, amp, h=((1, 1),)): ph = np.cumsum(f) / R * 2 * np.pi; return sum(np.sin(ph * k) * a for k, a in h) * amp
# marmot: one hard, clear whistle that drops a little at the end
n = int(R * .42); t = np.linspace(0, 1, n); f = 2750 + 260 * np.sin(np.pi * np.minimum(1, t * 2.6) * .5) - 420 * np.clip((t - .62) / .38, 0, 1) ** 1.6; a = np.minimum(1, t * 28) * np.exp(-t * 1.7) * (1 - np.clip((t - .86) / .14, 0, 1)); save('amarmot', echo(tone(f, a, ((1, 1), (2, .13), (3, .04))) + rg.normal(0, .012, n) * a))
# pika: a short nasal "eep", twice
def eep(v): n = int(R * .16); t = np.linspace(0, 1, n); return tone((1120 - 190 * t ** 1.4) * v, np.sin(np.pi * t ** .55) ** .8, ((1, .25), (2, .5), (3, .85), (4, 1), (5, .7), (6, .35), (7, .15)))
save('apika', echo(np.concatenate([np.nan_to_num(eep(1)), np.zeros(int(R * .38)), np.nan_to_num(eep(.97))]), (.07, .13), (.14, .08)))
# elk: a rough low start that climbs in steps to a long high whistle, falls, and ends in grunts
n = int(R * 2.7); t = np.linspace(0, 2.7, n); f = np.interp(t, [0, .25, .5, .8, 1.15, 1.9, 2.2, 2.7], [210, 330, 640, 1120, 1720, 1780, 1250, 420]); j = 1 + .006 * np.sin(2 * np.pi * 5.4 * t); amp = np.interp(t, [0, .12, .6, 1.1, 1.95, 2.3, 2.7], [0, .4, .55, .95, 1, .6, 0])
b = tone(f * j, amp, ((1, 1), (2, .34), (3, .16), (4, .07))) + tone(f * j * .5, amp * np.interp(t, [0, .7, 1.2, 2.7], [.7, .3, .08, .05]), ((1, 1), (2, .5), (3, .3))) + np.convolve(rg.normal(0, 1, n), np.ones(3) / 3, 'same') * amp * .05
def grunt(): n = int(R * .17); t = np.linspace(0, 1, n); return tone(150 - 40 * t, np.sin(np.pi * t) ** .7, ((1, 1), (2, .8), (3, .55), (4, .4), (5, .25))) * (1 + .5 * np.sin(np.linspace(0, 40, n))) * .42
g = np.concatenate([np.concatenate([np.nan_to_num(grunt()), np.zeros(int(R * .17))]) for _ in range(3)]); save('aelk', echo(np.concatenate([b, np.zeros(int(R * .08)), g]), (.21, .37, .6), (.22, .15, .1)))

gap = lambda d: np.zeros(int(R * d))
def slur(f0, f1, d, h=((1, 1), (2, .06)), k=.6, v=1): n = int(R * d); t = np.linspace(0, 1, n); return tone(f0 + (f1 - f0) * t ** 1.2, np.sin(np.pi * t ** .8) ** k * v, h)
FAR = dict(d=(.09, .17, .29, .46), g=(.3, .22, .15, .09))
# canyon wren: a cascade of clear whistles tumbling down the wall, slower and slower
L = []; N = 15
for i in range(N): u = i / (N - 1); f = 5700 * (2150 / 5700) ** (u ** .9); L += [slur(f * 1.17, f * .86, .1 + .12 * u ** 1.4, v=.75 + .25 * np.sin(np.pi * u)), gap(.022 + .085 * u ** 1.6)]
save('canyonwren', echo(np.concatenate(L), **FAR))
# mountain chickadee: "cheese-bur-ger"
save('mtnchickadee', echo(np.concatenate([slur(4250, 4180, .33, k=.5), gap(.07), slur(3480, 3440, .2, k=.5), gap(.05), slur(3450, 3400, .3, k=.5)]), (.08, .15, .24), (.2, .14, .08)))
# varied thrush: one long, eerie, buzzing note, then another at a different pitch
def vt(f, d): n = int(R * d); t = np.arange(n) / R; a = np.sin(np.pi * np.linspace(0, 1, n)) ** .55; return (tone(np.full(n, f), a) * .6 + tone(np.full(n, f * 1.006), a) * .5) * (.62 + .38 * np.sin(2 * np.pi * 96 * t))
save('variedthrush', echo(np.concatenate([vt(3350, 1.7), gap(2.6), vt(2720, 1.6), gap(2.4), vt(3920, 1.5)]), **FAR))
# great horned owl: hoo, h'HOO, hoo, hoo
def hoo(f, d, v): n = int(R * d); t = np.linspace(0, 1, n); return tone(f * (1 + .05 * np.sin(np.pi * t)), np.sin(np.pi * np.clip(t, 0, 1) ** .75) ** .7 * v, ((1, 1), (2, .22), (3, .06)))
save('hornedowl', echo(np.concatenate([hoo(310, .34, .8), gap(.22), hoo(318, .13, .7), gap(.05), hoo(335, .42, 1), gap(.42), hoo(306, .46, .9), gap(.4), hoo(302, .5, .85)]), (.16, .3, .5), (.3, .22, .14)))
# poorwill: "poor-will-ip", over and over in the dark
one = np.concatenate([slur(1420, 1060, .15, v=.8), gap(.025), slur(1080, 1720, .19), gap(.02), slur(1250, 1080, .06, v=.45)])
save('poorwill', echo(np.concatenate([np.concatenate([one, gap(.72 + .05 * rg.random())]) for _ in range(7)]), **FAR))
# Pacific treefrogs: two-part "krrr-eek" from a dozen throats round a pond, twelve seconds of it
T = 14; X = np.zeros(int(R * T))
def rib(p):
    out = []
    for d, r0, r1, v in ((.13, 78, 100, .7), (.17, 96, 128, 1)):
        n = int(R * d); t = np.linspace(0, 1, n); pu = np.maximum(0, np.sin(2 * np.pi * np.cumsum(r0 + (r1 - r0) * t) / R)) ** 2.4; c = np.cumsum((1750 + 750 * t) * p) / R * 2 * np.pi; out += [(np.sin(c) + .6 * np.sin(c * .47) + .22 * np.sin(c * 1.9)) * pu * np.sin(np.pi * t ** .7) ** .6 * v, gap(.03)]
    return np.concatenate(out)
for k in range(13):
    p = rg.uniform(.86, 1.17); v = rg.uniform(.15, 1) ** 1.5; t = rg.random() * 1.2; step = rg.uniform(.62, .95)
    while t < T - .5:
        if np.sin(t * .8 + k * .7) > -.55: q = rib(p * rg.uniform(.99, 1.01)); i = int(t * R); X[i:i + len(q)] += q[:len(X) - i] * v
        t += step * rg.uniform(.95, 1.06)
save('treefrogs', X)

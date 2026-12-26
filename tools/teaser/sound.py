"""The teaser's sound, made from nothing: python3 sound.py marks.json out.wav

Water and a low drone, one plucked note for each service the fish puts in place, a chord when the month is full;
then the music stops, the school rushes round, and a deep swell stands where the mark stands."""
import json, sys, wave
import numpy as np

SR, END = 48000, 15.0
marks = json.load(open(sys.argv[1])); T, jobs = marks["T"], marks["jobs"]
N = int(SR * END); t = np.arange(N) / SR; rng = np.random.default_rng(7)
left, right = np.zeros(N), np.zeros(N); wetL, wetR = np.zeros(N), np.zeros(N)


def add(sig, at, gain=1.0, pan=0.0, wet=0.3):
    i = int(at * SR); n = min(len(sig), N - i)
    if n <= 0: return
    a, b = gain * np.cos((pan + 1) * np.pi / 4), gain * np.sin((pan + 1) * np.pi / 4)
    left[i:i + n] += sig[:n] * a; right[i:i + n] += sig[:n] * b
    wetL[i:i + n] += sig[:n] * a * wet; wetR[i:i + n] += sig[:n] * b * wet


def band(n, lo, hi, seed=0):
    """Noise between two frequencies."""
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(np.random.default_rng(seed).standard_normal(n))
    s *= 1 / (1 + (f / hi) ** 6) * (1 - 1 / (1 + (f / lo) ** 6)); x = np.fft.irfft(s, n); return x / np.abs(x).max()


def ease(x, a, b):
    k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)


def pluck(freq, length=2.2, bright=1.0):
    x = np.arange(int(SR * length)) / SR
    y = sum(g * np.sin(2 * np.pi * freq * m * x) * np.exp(-x * d) for m, g, d in ((1, 1, 2.6), (2, .28, 4.5), (3.01, .16 * bright, 8), (5.4, .09 * bright, 16)))
    return y * np.minimum(1, x * 400)


def swept(length, f0, f1, width, seed, shape):
    """A rush of water: noise whose colour slides from f0 to f1."""
    n = int(SR * length); x = np.linspace(0, 1, n); out = np.zeros(n); steps = 9
    for k in range(steps):
        c = f0 * (f1 / f0) ** (k / (steps - 1)); w = np.exp(-((x - k / (steps - 1)) * steps / 1.5) ** 2); out += band(n, c / width, c * width, seed + k) * w
    return out * shape(x)


# water, all the way until the name
bed = band(N, 40, 420, 1) * .5 + band(N, 300, 1400, 2) * .09
level = ease(t, .1, 1.6) * (1 - .55 * ease(t, T["turn"], T["there"])) * (1 - .9 * ease(t, T["write"] + .4, T["solid"]))
add(bed * level * (1 + .3 * np.sin(2 * np.pi * .23 * t)), 0, .2, 0, .1)
# a warm low chord under the work: D, A, and an octave
warm = sum(g * np.sin(2 * np.pi * f * t + 1.5 * np.sin(2 * np.pi * .11 * t + p)) for f, g, p in ((73.42, 1, 0), (110, .6, 1), (146.83, .35, 2), (220.6, .12, 3)))
add(warm * ease(t, .3, 2.2) * (1 - ease(t, T["turn"] - .1, T["turn"] + .5)), 0, .085, 0, .3)
# one note a service, climbing
notes = [293.66, 369.99, 440, 493.88, 587.33, 493.88, 659.26, 587.33, 739.99, 880]
for i, at in enumerate(jobs):
    add(pluck(notes[i]), at, .2, -.5 + (i * .37) % 1, .55); add(pluck(notes[i] / 2, 1.2, .3), at, .08, 0, .3)
    n = int(SR * .09); x = np.arange(n) / SR; add(np.sin(2 * np.pi * (420 * x + 5200 * x * x)) * np.exp(-x * 45), at - .02, .16, 0, .2)
for k, f in enumerate((293.66, 440, 587.33, 739.99, 1174.66)): add(pluck(f, 3), T["hover"] - .1 + k * .035, .11, -.4 + k * .2, .7)
# the turn: a dry drop, then the school going round faster and faster
drop = np.arange(int(SR * 1.4)) / SR; add(np.sin(2 * np.pi * (95 * drop - 22 * drop ** 2)) * np.exp(-drop * 3) * np.minimum(1, drop * 200), T["turn"], .3, 0, .5)
span = T["there"] - T["turn"]; n = int(SR * (span + .5)); x = np.linspace(0, span + .5, n); turns = np.cumsum(1.2 + 3.4 * (x / span) ** 1.6) / SR
rush = (band(n, 500, 3800, 20) * .7 + band(n, 2500, 9000, 21) * .25) * ease(x, 0, span * .9) ** 1.5 * (1 - ease(x, span - .05, span + .35)) * (.55 + .45 * np.sin(2 * np.pi * turns))
pan = .8 * np.cos(2 * np.pi * turns); i = int(T["turn"] * SR); a = .33
for buf, w, sgn in ((left, 1, -1), (right, 1, 1), (wetL, .4, -1), (wetR, .4, 1)): buf[i:i + n] += rush * a * w * np.sqrt((1 + sgn * pan) / 2)
# it stands: a deep swell and an uneasy cluster that holds its breath until the fish goes
x = np.arange(int(SR * 2.6)) / SR; add((np.sin(2 * np.pi * (41 * x + 14 * (1 - np.exp(-x * 9)) / 9 * 3)) + .4 * np.sin(2 * np.pi * 82 * x)) * np.exp(-x * 1.7) * np.minimum(1, x * 120), T["there"] - .12, .62, 0, .4)
gap = T["flee"] - T["there"]; x = np.arange(int(SR * (gap + 1.6))) / SR
uneasy = sum(np.sin(2 * np.pi * f * x + 2 * np.sin(2 * np.pi * r * x)) for f, r in ((146.83, .3), (155.56, .41), (220, .23), (233.08, .37))) / 4
add(uneasy * ease(x, 0, gap * .9) * (1 - ease(x, gap, gap + 1.5)), T["there"], .17, 0, .7)
for k in (0, .36): b = np.arange(int(SR * .3)) / SR; add(np.sin(2 * np.pi * (58 * b - 40 * b * b)) * np.exp(-b * 16), T["there"] + .22 + k, .5, 0, .1)
# gone: the dash, and its bubbles
dash = swept(1.0, 350, 2600, 1.8, 40, lambda x: np.minimum(1, x * 7) * (1 - x) ** 1.6); add(dash, T["flee"], .55, -.3, .4)
for k in range(26):
    f = rng.uniform(480, 1500); b = np.arange(int(SR * .07)) / SR; add(np.sin(2 * np.pi * (f * b + f * 5 * b * b)) * np.exp(-b * 60), T["flee"] + .12 + rng.uniform(0, 1.3) ** 1.3, rng.uniform(.03, .1), rng.uniform(-.8, .8), .4)
# the name: the school pours into it, one low chord, one high note
pour = swept(T["solid"] - T["write"] + .3, 2400, 500, 2.0, 60, lambda x: np.sin(np.pi * x) ** 1.4); add(pour, T["write"], .24, 0, .4)
x = np.arange(int(SR * (END - T["solid"] + .1))) / SR
low = sum(g * np.sin(2 * np.pi * f * x) for f, g in ((36.71, .8), (73.42, 1), (110, .5), (146.83, .3))) * np.exp(-x * .75) * np.minimum(1, x * 60); add(low, T["solid"] - .1, .24, 0, .5)
add(pluck(587.33, 3, .6), T["solid"], .15, -.15, .9); add(pluck(880, 3, .4), T["by"], .1, .2, .9)

# a big soft room
n = int(SR * 2.8); x = np.arange(n) / SR
for wet, dry, seed in ((wetL, left, 90), (wetR, right, 91)):
    ir = band(n, 120, 3600, seed) * np.exp(-x * 2.3) * np.minimum(1, x * 90); ir /= np.sqrt((ir ** 2).sum()); size = 1 << int(np.ceil(np.log2(N + n)))
    dry += np.fft.irfft(np.fft.rfft(wet, size) * np.fft.rfft(ir, size), size)[:N] * .8
mix = np.stack([left, right], 1) * (1 - ease(t, END - .55, END - .02))[:, None]
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.7) * .72) * .9
with wave.open(sys.argv[2], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())

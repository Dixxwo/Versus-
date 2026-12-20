# Petite boîte à outils de synthèse pour les sons de Versus (tout est généré, aucun échantillon extérieur)
import numpy as np
from scipy import signal

SR = 44100
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(SR * d)) / SR


def silence(d):
    return np.zeros(int(SR * d))


def noise(d, color='white'):
    n = rng.standard_normal(int(SR * d))
    if color == 'pink':
        b, a = [0.049922035, -0.095993537, 0.050612699, -0.004408786], [1, -2.494956002, 2.017265875, -0.522189400]
        n = signal.lfilter(b, a, n) * 8
    elif color == 'brown':
        n = np.cumsum(n); n = signal.lfilter([1, -1], [1, -0.995], n) * 0.02
    return n


def filt(x, kind, f, order=2):
    nyq = SR / 2
    if kind in ('band', 'bandpass'):
        wn = [max(10, f[0]) / nyq, min(f[1], nyq * 0.95) / nyq]
        sos = signal.butter(order, wn, btype='bandpass', output='sos')
    else:
        sos = signal.butter(order, min(f, nyq * 0.95) / nyq, btype='lowpass' if kind == 'lp' else 'highpass', output='sos')
    return signal.sosfilt(sos, x)


def sweep_filter(x, kind, f0, f1, blocks=64, q=0.7):
    """Filtre dont la fréquence glisse de f0 à f1 (exponentiel), traité par blocs avec état continu."""
    out = np.zeros_like(x); n = len(x); bs = max(1, n // blocks)
    zi = None
    for i in range(0, n, bs):
        k = i / max(1, n - 1); f = f0 * (f1 / f0) ** k
        if kind == 'band':
            bw = f * q
            sos = signal.butter(2, [max(20, f - bw / 2) / (SR / 2), min(f + bw / 2, SR * 0.47) / (SR / 2)], btype='bandpass', output='sos')
        else:
            sos = signal.butter(2, min(f, SR * 0.47) / (SR / 2), btype='lowpass' if kind == 'lp' else 'highpass', output='sos')
        if zi is None or zi.shape != (sos.shape[0], 2):
            zi = signal.sosfilt_zi(sos) * 0
        seg, zi = signal.sosfilt(sos, x[i:i + bs], zi=zi)
        out[i:i + bs] = seg
    return out


def env(n_or_d, a=0.005, d=0.1, s=0.0, r=0.1, sus=0.0):
    """Enveloppe ADSR (secondes)."""
    total = n_or_d if isinstance(n_or_d, int) else int(SR * n_or_d)
    A, D, S_, R = int(a * SR), int(d * SR), int(sus * SR), int(r * SR)
    e = np.concatenate([np.linspace(0, 1, max(1, A)), np.linspace(1, s, max(1, D)), np.full(max(0, S_), s), np.linspace(s, 0, max(1, R))])
    if len(e) < total:
        e = np.concatenate([e, np.zeros(total - len(e))])
    return e[:total]


def expdec(d, tau, a=0.002):
    tt = t(d); e = np.exp(-tt / tau)
    A = int(a * SR)
    if A > 1:
        e[:A] *= np.linspace(0, 1, A)
    return e


def osc(f, d, kind='sine', phase=0.0):
    """f peut être un nombre ou un tableau (glissando)."""
    n = int(SR * d)
    fr = np.full(n, f, dtype=float) if np.isscalar(f) else np.asarray(f)[:n]
    ph = 2 * np.pi * np.cumsum(fr) / SR + phase
    if kind == 'sine':
        return np.sin(ph)
    if kind == 'tri':
        return 2 / np.pi * np.arcsin(np.sin(ph))
    if kind == 'saw':  # dents de scie adoucies (additive, 12 harmoniques)
        out = np.zeros(n)
        for k in range(1, 13):
            out += ((-1) ** (k + 1)) * np.sin(k * ph) / k * (fr * k < SR * 0.45)
        return out * 0.6
    if kind == 'square':
        out = np.zeros(n)
        for k in range(1, 14, 2):
            out += np.sin(k * ph) / k * (fr * k < SR * 0.45)
        return out * 0.8


def glide(f0, f1, d, curve='exp'):
    tt = np.linspace(0, 1, int(SR * d))
    return f0 * (f1 / f0) ** tt if curve == 'exp' else f0 + (f1 - f0) * tt


def fm(fc, ratio, index, d, index_env=None):
    tt = t(d); ie = index if index_env is None else index * index_env
    return np.sin(2 * np.pi * fc * tt + ie * np.sin(2 * np.pi * fc * ratio * tt))


_ir_cache = {}


def ir(size=2.0, damp=4000, pre=0.012):
    key = (round(size, 2), damp, pre)
    if key in _ir_cache:
        return _ir_cache[key]
    n = int(SR * size); r2 = np.random.default_rng(int(size * 100 + damp))
    L = r2.standard_normal(n) * np.exp(-np.arange(n) / (SR * size / 6.5))
    L = filt(L, 'lp', damp, 1)
    L = np.concatenate([np.zeros(int(pre * SR)), L])
    L /= np.sqrt(np.sum(L ** 2)) + 1e-9
    _ir_cache[key] = L
    return L


def reverb(x, mix=0.25, size=2.0, damp=5000):
    wet = signal.fftconvolve(x, ir(size, damp))[: len(x) + int(SR * size)]
    dry = np.concatenate([x, np.zeros(len(wet) - len(x))])
    return dry * (1 - mix * 0.4) + wet * mix


def mix(*parts):
    """parts = (signal, start_seconds, gain)"""
    n = max(int(s * SR) + len(x) for x, s, g in parts)
    out = np.zeros(n)
    for x, s, g in parts:
        i = int(s * SR); out[i:i + len(x)] += x * g
    return out


def sat(x, drive=2.0):
    return np.tanh(x * drive) / np.tanh(drive)


def fade(x, fin=0.002, fout=0.02):
    x = x.copy(); a, b = min(int(fin * SR), len(x) // 3), min(int(fout * SR), len(x) // 3)
    if a > 1: x[:a] *= np.linspace(0, 1, a)
    if b > 1: x[-b:] *= np.linspace(1, 0, b)
    return x


def trim(x, thresh=1e-4):
    idx = np.where(np.abs(x) > thresh * np.max(np.abs(x)))[0]
    return x[: idx[-1] + int(0.01 * SR)] if len(idx) else x


def norm(x, peak=0.89, rms=None):
    x = x - np.mean(x)
    if rms:
        cur = np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2)) + 1e-9
        x = x * (rms / cur)
    m = np.max(np.abs(x)) + 1e-9
    if m > peak:
        x = sat(x / m * 1.15, 1.2) * peak if rms else x / m * peak
    return x


# ---------- briques sonores ----------
def click(d=0.006, hp=3000, color='white'):
    return filt(noise(d, color), 'hp', hp) * expdec(d, d / 3)


def thump(f=90, d=0.25, drop=0.5):
    return osc(glide(f * 1.8, f * drop, d), d) * expdec(d, d / 4, 0.001)


def boom(f=55, d=1.6):
    b = osc(glide(f * 2.2, f * 0.7, d), d) * expdec(d, d / 3.5, 0.002)
    return sat(b, 1.6)


def whoosh(d=0.5, f0=400, f1=4000, q=0.9, color='pink', shape=None):
    n = noise(d, color)
    w = sweep_filter(n, 'band', f0, f1, q=q)
    e = shape if shape is not None else np.sin(np.linspace(0, np.pi, len(w))) ** 1.5
    return w * e


def shimmer(d=1.0, base=1800, n=14, seed=1, spread=2.2):
    r2 = np.random.default_rng(seed); out = np.zeros(int(SR * d))
    for _ in range(n):
        st = r2.uniform(0, d * 0.6); f = base * r2.uniform(1, spread); dd = r2.uniform(0.15, 0.5)
        g = osc(f, dd) * expdec(dd, dd / 4) * r2.uniform(0.3, 1)
        i = int(st * SR); out[i:i + len(g)] += g[: len(out) - i]
    return out


def bell(f, d=1.2, partials=(1, 2.76, 5.4, 8.93), decay=0.35):
    out = np.zeros(int(SR * d))
    for k, p in enumerate(partials):
        out += osc(f * p, d) * expdec(d, decay / (k + 1)) / (k + 1)
    return out


def riser(d=1.0, f0=200, f1=3000):
    n = whoosh(d, f0, f1, q=0.5, shape=np.linspace(0, 1, int(SR * d)) ** 2)
    tone_ = osc(glide(f0 / 2, f1 / 4, d), d, 'saw') * np.linspace(0, 1, int(SR * d)) ** 2
    return n + filt(tone_, 'lp', 3000) * 0.3


def crack(d=0.08):
    x = noise(d) * expdec(d, 0.012, 0.0005)
    return filt(x, 'hp', 900) + filt(x, 'band', (2000, 6000)) * 0.6


def paper(d=0.09, hp=2500):
    """frottement de carte : bruit rugueux modulé"""
    n = noise(d) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * rng.uniform(80, 160) * t(d))))
    return filt(filt(n, 'hp', hp), 'lp', 9000) * env(d, 0.004, d * 0.6, 0, d * 0.4)


def chord_pad(freqs, d, detune=0.006, lp=1600, attack=0.8):
    out = np.zeros(int(SR * d))
    for f in freqs:
        for dt in (-detune, 0, detune):
            out += osc(f * (1 + dt), d, 'saw', phase=rng.uniform(0, 6))
    out = filt(out, 'lp', lp)
    r = min(1.5, d * 0.3)
    return out * env(d, attack, 0.1, 1, r, sus=max(0, d - attack - 0.1 - r))

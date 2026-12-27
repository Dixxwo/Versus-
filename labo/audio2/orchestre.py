# Orchestre de Versus : joue des partitions avec de vrais instruments enregistrés (VSCO-2-CE et VCSL, domaine public CC0).
# Tout est rendu dans un tampon circulaire (notes, réverbération, compression) : la fin de boucle EST le début, sans raccord.
import os, re, json, glob, functools, numpy as np, soundfile as sf
from scipy import signal, ndimage
SR = 44100
ECH = os.environ.get('VERSUS_ECH', 'C:/Users/Melissa/Versus_rendus/musique/ech')
ACC = json.load(open(os.path.join(os.path.dirname(ECH), 'accord.json')))
R = np.random.default_rng(1996)
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', n); return 12 * (int(m[3]) + 1) + PC[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]
def db(x): return 10 ** (x / 20)

_wav = {}
def wav(p):
    if p not in _wav:
        x, sr = sf.read(f'{ECH}/{p}', always_2d=True, dtype='float32')
        x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]
        a = np.abs(x).max(1); on = int(np.argmax(a > a.max() * .08)); _wav[p] = (x, sr, on)
    return _wav[p]

class Inst:
    """Instrument mélodique : note la plus proche, nuance selon la force, prises alternées."""
    def __init__(s, dossier, attaque=.01, relache=.25, avance=.03, filtre=''):
        s.z = {}; s.att, s.rel, s.av = attaque, relache, avance; s.rr = 0; s.c = {}
        fs = [p for p in ACC if p.startswith(dossier + '/') and filtre in p]; ks = [ACC[p]['k'] for p in fs]; k = max(set(ks), key=ks.count)
        for p in fs:
            if ACC[p]['k'] != k or abs(ACC[p]['cents']) > 58: continue
            f = os.path.basename(p); v = re.search(r'_(?:v|vl)(\d)|_(pp|p|mp|mf|f|ff|fff)[_.]', f)
            v = 0 if not v else int(v[1]) if v[1] else ['pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'].index(v[2])
            s.z.setdefault(ACC[p]['midi'], {}).setdefault(v, []).append(p)
    def note(s, m, d, v, decal=0):
        ks = sorted(s.z, key=lambda k: abs(k - m)); k = ks[min(decal, len(ks) - 1)]; L = sorted(s.z[k]); lay = s.z[k][L[min(len(L) - 1, int(v * len(L)))]]
        s.rr += 1; p = lay[s.rr % len(lay)]; key = (p, m, round(d, 3))
        if key in s.c: return s.c[key] * (.25 + .75 * v)
        x, sr, on = wav(p); ratio = 2 ** ((m - k - ACC[p]['cents'] / 100) / 12) * sr / SR
        deb = max(0, on - int(s.av * sr)); n = int((d + s.rel) * SR); pos = deb + np.arange(n) * ratio; pos = pos[pos < len(x) - 4]
        y = np.stack([ndimage.map_coordinates(x[deb:int(pos[-1]) + 4, c], [pos - deb], order=3, mode='nearest') for c in (0, 1)], 1)
        ref = y[int(.03 * SR):int(max(.25, min(d, 1.5)) * SR)]; y /= np.sqrt((ref ** 2).mean()) + 1e-6; y *= .1
        a = max(2, int(s.att * SR)); y[:a] *= np.sin(np.linspace(0, np.pi / 2, a))[:, None] ** 2
        r = min(int(s.rel * SR), len(y)); y[-r:] *= np.cos(np.linspace(0, np.pi / 2, r))[:, None] ** 2
        s.c[key] = y.astype('float32'); return s.c[key] * (.25 + .75 * v)

class Coup:
    """Percussion : quelques prises, crête normalisée, hauteur réglable."""
    def __init__(s, *motifs, ton=0, duree=None, coupe=None):
        s.f = [os.path.relpath(p, ECH).replace('\\', '/') for m in motifs for p in sorted(glob.glob(f'{ECH}/{m}'))]; assert s.f, motifs
        s.t, s.d, s.lp, s.rr, s.c = ton, duree, coupe, 0, {}
    def note(s, m, d, v, decal=0):
        s.rr += 1; p = s.f[s.rr % len(s.f)]
        if p not in s.c:
            x, sr, on = wav(p); ratio = 2 ** (s.t / 12) * sr / SR; deb = max(0, on - int(.003 * sr)); n = int((len(x) - deb - 4) / ratio)
            if s.d: n = min(n, int(s.d * SR))
            pos = np.arange(n) * ratio; y = np.stack([ndimage.map_coordinates(x[deb:, c], [pos], order=1) for c in (0, 1)], 1)
            f = min(n, int(.12 * SR if n < SR else .6 * SR)); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 2
            if s.lp: y = signal.sosfilt(signal.butter(2, s.lp / (SR / 2), output='sos'), y, axis=0)
            s.c[p] = (y / (np.abs(y).max() + 1e-6) * .6).astype('float32')
        return s.c[p] * v ** 1.4

class Choeur:
    """Chœur synthétisé : chaque chanteur a sa hauteur, son vibrato, son timbre ; voyelles par formants."""
    V = {'a': [(700, 1), (1150, .55), (2700, .22), (3500, .13)], 'o': [(430, 1), (820, .5), (2500, .12), (3400, .07)], 'u': [(330, 1), (700, .25), (2300, .05), (3300, .03)]}
    def __init__(s, voy='a', n=9, attaque=.25, relache=.5): s.v, s.n, s.att, s.rel, s.c = voy, n, attaque, relache, {}
    def note(s, m, d, v, decal=0):
        key = (m, round(d, 3), s.v)
        if key not in s.c:
            sr = 22050; n = int((d + s.rel) * sr); t = np.arange(n) / sr; out = np.zeros((n, 2)); femme = m >= 60
            for i in range(s.n):
                r = R; f0 = 440 * 2 ** ((m - 69 + r.normal(0, .07)) / 12); vr, vd = r.uniform(4.6, 6), r.uniform(.12, .3)
                derive = np.interp(t, np.linspace(0, t[-1], 9), r.normal(0, .05, 9)); mont = np.exp(-t / .07) * r.uniform(-.6, -.1)
                st = derive + mont + vd * np.clip((t - .25) / .5, 0, 1) * np.sin(2 * np.pi * vr * t + r.uniform(0, 6)); ph = 2 * np.pi * np.cumsum(f0 * 2 ** (st / 12)) / sr
                sc = r.uniform(.95, 1.06) * (1.13 if femme else 1); y = np.zeros(n); k = 1
                while k * f0 < 5200 and k < 48:
                    f = k * f0; g = sum(a * np.exp(-.5 * ((f - c * sc) / (90 + c * .07)) ** 2) + a * .05 / (1 + ((f - c * sc) / 300) ** 2) for c, a in s.V[s.v]) / k ** .55
                    if g > .002: y += g * np.sin(k * ph + r.uniform(0, 6))
                    k += 1
                tr = 1 + .12 * np.interp(t, np.linspace(0, t[-1], 14), r.normal(0, 1, 14)); e = np.clip((t - r.uniform(0, .05)) / s.att, 0, 1); e = e * e * (3 - 2 * e)
                pan = r.uniform(.12, .88); y *= tr * e; out += y[:, None] * [np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)]
            so = signal.butter(2, [600 / (sr / 2), 5000 / (sr / 2)], 'band', output='sos'); out += signal.sosfilt(so, R.normal(0, 1, (n, 2)), axis=0) * np.abs(out).max() * .012 * np.clip(t / .3, 0, 1)[:, None]
            rr = int(s.rel * sr); out[-rr:] *= np.cos(np.linspace(0, np.pi / 2, rr))[:, None] ** 2
            y = signal.resample_poly(out, 2, 1, axis=0); s.c[key] = (y / (np.sqrt((y ** 2).mean()) + 1e-9) * .1).astype('float32')
        return s.c[key] * (.25 + .75 * v)

class Sub:
    """Fondamentale très grave, pour le poids."""
    def note(s, m, d, v, decal=0):
        t = np.arange(int((d + .2) * SR)) / SR; f = 440 * 2 ** ((m - 69) / 12); y = np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t)
        return np.repeat((y * np.clip(t / .06, 0, 1) * np.clip((d + .2 - t) / .2, 0, 1) * .1 * v)[:, None], 2, 1)

class Morceau:
    def __init__(s, bpm, mesures): s.b = 60 / bpm; s.mes = mesures; s.N = int(round(mesures * 4 * s.b * SR)); s.p = {}
    def piste(s, nom, pan=0, niveau=-24, rev=.3, coupe_bas=None, coupe_haut=None): s.p[nom] = dict(x=np.zeros((s.N, 2), 'float64'), pan=pan, lv=niveau, rev=rev, hp=coupe_bas, lp=coupe_haut); return nom
    def jouer(s, piste, inst, t, m, d, v=.7, decal=0, jeu=.006):
        """t et d en temps (noires) depuis le début du morceau"""
        y = inst.note(m, d * s.b, float(np.clip(v + R.normal(0, .025), .05, 1)), decal)
        i = int((t * s.b + R.normal(0, jeu) - getattr(inst, 'av', 0) * .6) * SR) % s.N; x = s.p[piste]['x']
        while len(y):
            k = min(len(y), s.N - i); x[i:i + k] += y[:k]; y = y[k:]; i = 0
    def mixer(s, lufs, crete=-1.2, compresse=True):
        ir = salle(); N = s.N; IR = [np.fft.rfft(np.bincount(np.arange(len(ir)) % N, ir[:, c], N)) for c in (0, 1)]
        sec, env = np.zeros((N, 2)), np.zeros((N, 2)); s.niv = {}
        for nom, p in s.p.items():
            x = p['x']
            if not np.any(x): continue
            for f, k in ((p['hp'], 'highpass'), (p['lp'], 'lowpass')):
                if f: x = circ(x, signal.butter(2, f / (SR / 2), k, output='sos'))
            x = x * db(p['lv'] - sonie(x)); a = p['pan']; g = np.array([np.cos((a + 1) * np.pi / 4), np.sin((a + 1) * np.pi / 4)]) * 2 ** .5; x = x * g
            if a: x = np.stack([np.roll(x[:, 0], int(max(a, 0) * 18)), np.roll(x[:, 1], int(max(-a, 0) * 18))], 1)
            s.niv[nom] = sonie(x); sec += x * (1 - .25 * p['rev']); env += x * p['rev']
        env = circ(env, signal.butter(2, 170 / (SR / 2), 'highpass', output='sos')); wet = np.stack([np.fft.irfft(np.fft.rfft(env[:, c]) * IR[c], N) for c in (0, 1)], 1)
        y = circ(sec + wet, signal.butter(2, 30 / (SR / 2), 'highpass', output='sos'))
        F = np.fft.rfftfreq(N, 1 / SR); eq = db(5 / (1 + (2600 / np.maximum(F, 1)) ** 2) - 2 * np.exp(-.5 * (np.log2(np.maximum(F, 1) / 280) / .8) ** 2))  # clarté : aigus +5 dB, bas-médium -2 dB
        y = np.fft.irfft(np.fft.rfft(y, axis=0) * eq[:, None], N, axis=0); y = colle(y) if compresse else y; y *= db(lufs - sonie(y)); y = limiteur(y, db(crete)); y *= min(1, db(crete) / np.abs(y).max()); return y

def circ(x, sos): n = len(x); k = min(n, 3 * SR); return signal.sosfilt(sos, np.concatenate([x[-k:], x]), axis=0)[k:]
@functools.cache
def salle(d=3.4):
    """Réponse d'une grande salle de pierre : premières réflexions, puis traîne plus courte dans l'aigu."""
    r = np.random.default_rng(7); n = int(d * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for lo, hi, rt in ((60, 300, 2.9), (300, 1200, 2.7), (1200, 3500, 2.0), (3500, 9000, 1.1)):
        out += signal.sosfilt(signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'), r.normal(0, 1, (n, 2)), axis=0) * np.exp(-6.9 * t / rt)[:, None]
    out *= np.clip((t - .022) / .05, 0, 1)[:, None]; out *= .9 / np.sqrt((out ** 2).sum(0))
    for k in range(14): out[int(r.uniform(.012, .085) * SR), k % 2] += r.uniform(.05, .13) * r.choice([-1, 1])
    return out
def _k(x):  # pondération K (UIT-R BS.1770)
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]; b2, a2 = [1, -2, 1], [1, -1.99004745483398, .99007225036621]
    return signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)
def blocs(x):
    y = _k(x) ** 2; h = int(.1 * SR); m = np.add.reduceat(y.sum(1), np.arange(0, len(y) - h, h)) / h; w = np.convolve(m, np.ones(4) / 4, 'valid'); return -.691 + 10 * np.log10(w + 1e-12)
def sonie(x):
    l = blocs(x); l = l[l > -70]
    if not len(l): return -70
    m = lambda q: 10 * np.log10(np.mean(10 ** (q / 10))); return float(m(l[l > m(l) - 10]))
def colle(x, seuil=-20, ratio=2.0):
    """compression douce qui soude l'orchestre"""
    x = x * db(-17 - sonie(x)); xx = np.concatenate([x, x]); e = signal.sosfilt(signal.butter(1, 6 / (SR / 2), output='sos'), (xx ** 2).mean(1)); l = 10 * np.log10(np.maximum(e, 1e-9))
    return x * db(-np.maximum(0, l - seuil) * (1 - 1 / ratio))[len(x):, None]
def limiteur(x, c):
    k = int(.004 * SR) | 1; a = np.abs(x).max(1); g = np.minimum(1, c / np.maximum(a, 1e-9)); g = ndimage.minimum_filter1d(g, 2 * k + 1, mode='wrap'); return x * ndimage.uniform_filter1d(g, k, mode='wrap')[:, None]

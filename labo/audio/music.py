# Musiques de duel de Versus : 3 boucles (calme, intense, danger) en ré mineur, 90 BPM, 16 mesures, enchaînables sans coupure
import numpy as np, subprocess
from scipy.io import wavfile
from dsp import *

BPM = 90; BEAT = 60 / BPM; BAR = BEAT * 4; BARS = 16; L = BAR * BARS
N = int(SR * L); TAIL = int(SR * 4)
# accords (fondamentales, notes) — 2 mesures chacun : Rém, Sib, Solm, La (puis variation Rém, Fa, Sib, La)
PROG = [(73.4, [146.8, 174.6, 220]), (58.3, [116.5, 146.8, 174.6]), (49.0, [98, 116.5, 146.8]), (55, [110, 138.6, 164.8]),
        (73.4, [146.8, 174.6, 220]), (87.3, [174.6, 220, 261.6]), (58.3, [116.5, 146.8, 174.6]), (55, [110, 138.6, 164.8])]
R = np.random.default_rng(3)


def track():
    return np.zeros(N + TAIL)


def put(tr, x, at):
    i = int(at * SR); j = min(len(tr), i + len(x)); tr[i:j] += x[: j - i]


def loopify(x):
    """replie la queue (après la fin de boucle) sur le début : boucle sans coupure"""
    y = x[:N].copy(); y[:TAIL] += x[N:N + TAIL]; return y


def bass(pattern='8th', gain=1.0):
    tr = track()
    step = BEAT / 2 if pattern == '8th' else BEAT / 4 if pattern == '16th' else BEAT
    for b in range(BARS):
        root = PROG[b // 2][0]
        for k in range(int(BAR / step)):
            st = b * BAR + k * step; d = step * 0.95
            acc = 1.0 if k % (4 if pattern == '16th' else 2) == 0 else 0.7
            n = osc(root, d) * 0.8 + filt(osc(root, d, 'saw'), 'lp', 420) * 0.5
            put(tr, n * env(d, 0.004, d * 0.6, 0.4, d * 0.35, sus=0) * acc * gain, st)
    return sat(tr * 1.2, 1.5)


def pads(lp=1100, dissonant=False, gain=1.0):
    L_, R_ = track(), track()
    for c in range(BARS // 2):
        notes = list(PROG[c][1])
        if dissonant: notes = notes + [notes[0] * 1.059]
        d = BAR * 2 + 0.8
        L_[:] += 0; put(L_, chord_pad(notes, d, 0.007, lp, attack=1.0) * gain, c * BAR * 2)
        put(R_, chord_pad([n * 1.002 for n in notes], d, 0.009, lp, attack=1.1) * gain, c * BAR * 2)
    return L_, R_


def drone(gain=1.0):
    tr = track(); d = L + 4
    x = osc(36.7, d) * 0.6 + filt(osc(73.4, d, 'saw'), 'lp', 200) * 0.3
    x *= 0.85 + 0.15 * np.sin(2 * np.pi * t(d) / (BAR * 2))
    put(tr, x * gain, 0); return tr


def strings(sub=4, gain=1.0, octave=2):
    L_, R_ = track(), track(); step = BEAT / sub
    for b in range(BARS):
        notes = [n * octave for n in PROG[b // 2][1]]; seq = [notes[0], notes[1], notes[2], notes[1]]
        for k in range(int(BAR / step)):
            f = seq[k % 4]; d = step * 0.9; st = b * BAR + k * step
            vib = f * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t(d)))
            x = filt(osc(vib, d, 'saw'), 'band', (300, 2800)) * env(d, 0.01, d * 0.5, 0.5, d * 0.4, sus=0)
            acc = 1.0 if k % 4 == 0 else 0.75
            put(L_ if k % 2 == 0 else R_, x * gain * acc, st); put(R_ if k % 2 == 0 else L_, x * gain * acc * 0.5, st + 0.012)
    return L_, R_


def kick():
    return sat(mix((osc(glide(110, 42, 0.35), 0.35) * expdec(0.35, 0.09, 0.001), 0, 1), (click(0.004, 1500), 0, 0.3)), 1.4)


def taiko():
    return mix((osc(glide(95, 60, 0.6), 0.6) * expdec(0.6, 0.15), 0, 1), (filt(noise(0.3, 'pink'), 'lp', 900) * expdec(0.3, 0.05), 0, 0.6))


def hat(d=0.05):
    return filt(noise(d), 'hp', 7000) * expdec(d, 0.012)


def drums(level='calm'):
    tr = track()
    for b in range(BARS):
        s = b * BAR
        if level == 'calm':
            put(tr, kick() * 0.7, s)
            if b % 4 == 3: put(tr, taiko() * 0.6, s + BEAT * 3)
        elif level == 'intense':
            for q in (0, 2): put(tr, kick(), s + q * BEAT)
            put(tr, kick() * 0.6, s + 2.5 * BEAT)
            put(tr, taiko() * 0.8, s + BEAT); put(tr, taiko() * 0.9, s + 3 * BEAT)
            for k in range(16): put(tr, hat(0.04) * (0.35 if k % 2 else 0.2), s + k * BEAT / 4)
            if b % 4 == 3:
                for k in range(4): put(tr, taiko() * (0.5 + 0.15 * k), s + 3 * BEAT + k * BEAT / 4)
        else:  # danger : battement de cœur + tambours serrés
            for q in (0, 1, 2, 3):
                put(tr, kick(), s + q * BEAT); put(tr, kick() * 0.55, s + q * BEAT + 0.18)
            for k in range(16): put(tr, hat(0.03) * 0.25, s + k * BEAT / 4)
            if b % 2 == 1: put(tr, taiko(), s + 3.5 * BEAT)
    return tr


def risers(every=4, gain=1.0):
    tr = track()
    for b in range(every - 1, BARS, every):
        r = riser(BAR, 200, 3500) * gain; put(tr, r, b * BAR)
        put(tr, boom(45, 2.0) * gain * 0.8, (b + 1) * BAR) if b + 1 < BARS else put(tr, boom(45, 2.0) * gain * 0.8, 0)
    return tr


def atmos(gain=1.0):
    tr = track()
    for b in range(0, BARS, 2):
        put(tr, shimmer(BAR * 1.5, 1400, 10, 100 + b, 2.0) * gain, b * BAR + R.uniform(0, BAR))
    return tr


def render(name, parts):
    Lm, Rm = track(), track()
    for (l, r, g, rev) in parts:
        if rev:
            l = reverb(l, rev, 2.6, 4500)[: len(Lm)]; r = reverb(r, rev, 2.9, 4500)[: len(Rm)]
        Lm[: len(l)] += l * g; Rm[: len(r)] += r * g
    Lm, Rm = loopify(Lm), loopify(Rm)
    st = np.stack([Lm, Rm], 1); st = filt(st.T, 'lp', 13000).T if False else st
    st = sat(st / (np.max(np.abs(st)) + 1e-9) * 1.3, 1.3) * 0.8
    w = f'wav/{name}.wav'; wavfile.write(w, SR, (st * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-b:a', '112k', f'/home/claude/versus-/assets/audio/music/{name}.mp3'], check=True)
    print(name, round(L, 2), 's')


if __name__ == '__main__':
    import os; os.makedirs('/home/claude/versus-/assets/audio/music', exist_ok=True)
    pL, pR = pads(1000); dr = drone(); at = atmos()
    b8 = bass('8th'); b4 = bass('4th'); dc = drums('calm')
    render('duel_calm', [(pL, pR, 0.22, 0.35), (dr, dr, 0.35, 0), (b4, b4, 0.28, 0), (dc, dc, 0.45, 0.15), (at, at, 0.12, 0.4)])
    sL, sR = strings(4, 1.0, 2); di = drums('intense'); ri = risers(4)
    render('duel_intense', [(pL, pR, 0.2, 0.35), (dr, dr, 0.3, 0), (b8, b8, 0.4, 0), (sL, sR, 0.14, 0.3), (di, di, 0.5, 0.12), (ri, ri, 0.25, 0.3), (at, at, 0.1, 0.4)])
    dL, dR = pads(1500, True); s2L, s2R = strings(4, 1.0, 4); b16 = bass('16th'); dd = drums('danger'); rd = risers(2, 1.0)
    render('duel_danger', [(dL, dR, 0.22, 0.35), (dr, dr, 0.35, 0), (b16, b16, 0.42, 0), (s2L, s2R, 0.1, 0.3), (sL, sR, 0.08, 0.3), (dd, dd, 0.5, 0.12), (rd, rd, 0.28, 0.3)])

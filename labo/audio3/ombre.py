# « Le Trône d'Ombre » : bande-son sombre de Versus. Ré mineur, cuivres graves, orgue, chœur d'hommes, gros tambours, basses saturées. Aucun mode oriental.
# Même orchestre enregistré que audio2 (VSCO-2-CE et VCSL, CC0) + synthèse. Thème original.
# Usage : VERSUS_ECH=<dossier>/ech python3 ombre.py <sortie> [nom…]   (musiques : menu arene duel_calme duel_combat duel_danger ; sinon n'importe quel son de audio-map.js)
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio2'))
import numpy as np, lameenc
import orchestre as O, partitions as P, bruitages as BR, evenements as EV
from orchestre import SR, signal, Inst, Coup, Choeur, Morceau, db
from partitions import I, FAB, lire, melodie, tenues, ostinato, rythme, basse, voix, S, B, V, MB, ID
AO = V + 'Aerophones/Edge-blown Aerophones/Pipe Organ/'

# ---------- instruments de l'ombre ----------
def scie(f, t, ph): return 2 * ((f * t + ph) % 1) - 1
def passebas(x, f, o=2): return signal.sosfilt(signal.butter(o, min(.95, f / (SR / 2)), output='sos'), x, axis=0)
def passehaut(x, f, o=2): return signal.sosfilt(signal.butter(o, f / (SR / 2), 'highpass', output='sos'), x, axis=0)
def balaye(x, fr, t):  # passe-bas dont la fréquence bouge : fondu entre 8 filtres
    F = np.geomspace(max(40, fr.min()), fr.max() + 1, 8); p = np.interp(np.log(fr), np.log(F), np.arange(8)); out = np.zeros_like(x)
    for k, f in enumerate(F): out += passebas(x, f) * np.clip(1 - np.abs(p - k), 0, 1)[:, None]
    return out
class Braam:
    """le grand coup de cuivre : scies désaccordées, filtre qui s'ouvre d'un coup puis se referme, saturation"""
    def __init__(s, haut=1700, att=.02, sat=3, rel=.9): s.h, s.a, s.sat, s.r, s.c = haut, att, sat, rel, {}
    def note(s, m, d, v, decal=0):
        k = (m, round(d, 3))
        if k not in s.c:
            n = int((d + s.r) * SR); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12); r = np.random.default_rng(int(m)); x = np.zeros((n, 2))
            for c in (0, 1):
                for dt in (-.13, -.07, 0, .06, .12): x[:, c] += scie(f * 2 ** ((dt + r.normal(0, .015)) / 12) , t, r.uniform())
            x = np.tanh(x * .5 * s.sat); fr = 90 + s.h * np.clip(t / s.a, 0, 1) * np.exp(-t / (.35 * d + .25)) + 160; y = balaye(x, fr, t); y = np.tanh(y * 1.4)
            e = np.clip(t / .008, 0, 1) * np.exp(-np.maximum(0, t - d * .7) / (.3 * s.r)); s.c[k] = (y * e[:, None] * .22).astype('float32')
        return s.c[k] * v
class Gronde:
    """basse qui gronde : deux scies très graves, battement lent, harmoniques audibles sur un petit haut-parleur"""
    def __init__(s, fc=420, rel=.12): s.fc, s.r, s.c = fc, rel, {}
    def note(s, m, d, v, decal=0):
        k = (m, round(d, 3))
        if k not in s.c:
            n = int((d + s.r) * SR); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12); x = scie(f * .997, t, .1) + scie(f * 1.004, t, .6) + .8 * np.sin(2 * np.pi * f / 2 * t)
            y = np.stack([x, scie(f * 1.002, t, .3) + scie(f * .995, t, .8) + .8 * np.sin(2 * np.pi * f / 2 * t)], 1); y = np.tanh(passebas(np.tanh(y * 1.6), s.fc, 4) * 1.8)
            e = np.clip(t / .006, 0, 1) * (.55 + .45 * np.exp(-t / .16)) * np.clip((d + s.r - t) / s.r, 0, 1); s.c[k] = (y * e[:, None] * .16).astype('float32')
        return s.c[k] * v
class Chute:
    """impact : un grave qui plonge (de f0 à f1), claquement, souffle sourd ; saturé pour rester audible partout"""
    def __init__(s, f0=150, f1=36, dec=.55, sat=2.6, bruit=.5): s.p = (f0, f1, dec, sat, bruit); s.c = None
    def note(s, m, d, v, decal=0):
        if s.c is None:
            f0, f1, dec, sat, br = s.p; n = int((dec * 5) * SR); t = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-t / .055); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / dec); y = np.tanh(y * sat)
            b = np.random.default_rng(5).normal(0, 1, (n, 2)); b = passebas(b, 900) * np.exp(-t / .07)[:, None] * 2.2 + passehaut(b, 2500) * np.exp(-t / .006)[:, None] * .5; y = y[:, None] * .8 + b * br
            y[-2000:] *= np.linspace(1, 0, 2000)[:, None]; s.c = (y / np.abs(y).max() * .6).astype('float32')
        return s.c * v
class Aspire:
    """montée : souffle et grave qui enflent, coupés net (d = durée)"""
    def __init__(s, f0=120, f1=2600, ton=1): s.f0, s.f1, s.ton = f0, f1, ton
    def note(s, m, d, v, decal=0):
        n = int(d * SR); t = np.arange(n) / SR; u = t / d; y = balaye(O.R.normal(0, 1, (n, 2)), s.f0 * (s.f1 / s.f0) ** (u ** 1.6), t) * .5
        if s.ton: f = 440 * 2 ** (((m or 38) - 69 + 12 * u ** 2) / 12); y += np.tanh(sum(scie(1, np.cumsum(f * k) / SR, .3 * k) for k in (1, 1.006, .995)) * .8)[:, None] * .22 * passebas(np.ones((n, 1)), 50) * s.ton
        y = passebas(y, s.f1 * 1.3) * (u ** 2.4)[:, None]; k = min(n, 260); y[-k:] *= np.linspace(1, 0, k)[:, None]; return y / (np.abs(y).max() + 1e-9) * .5 * v
class Rale:
    """énergie noire : modulation de fréquence rauque, qui descend (sens<0) ou monte"""
    def __init__(s, r=1.41, ind=6, sens=-7): s.r, s.i, s.s = r, ind, sens
    def note(s, m, d, v, decal=0):
        n = int(d * SR); t = np.arange(n) / SR; u = t / d; out = np.zeros((n, 2))
        for c in (0, 1):
            f = 440 * 2 ** ((m - 69 + s.s * u + (.08 if c else -.08)) / 12); ph = 2 * np.pi * np.cumsum(f) / SR; out[:, c] = np.sin(ph + s.i * (1 - .6 * u) * np.sin(ph * s.r + c) + 1.5 * np.sin(2 * np.pi * 27 * t))
        out = passebas(np.tanh(out * 1.6), 2800); e = np.clip(t / .015, 0, 1) * (1 - u) ** 1.5; return out * e[:, None] * .4 * v
Pp, Pi = BR.Papier, BR.Pierre
P._i.update(braam=Braam(), braamL=Braam(900, .25, 2.2, 1.6), gronde=Gronde(), grondeL=Gronde(260, .5), chute=Chute(), chuteP=Chute(110, 45, .16, 2, .6), chuteG=Chute(190, 30, 1.1, 3.4, .7), aspire=Aspire(), aspireS=Aspire(200, 3200, 0), rale=Rale(), raleM=Rale(1.5, 5, 9), raleG=Rale(.5, 8, -12),
    cuir=Pp(1500, 420, .2), cuirM=Pp(420, 1700, .7), cuirS=Pp(900, 2100, .5), souffle=Pp(180, 900, .7), souffleB=Pp(1100, 110, .2), roche=Pp(2600, 240, .03),
    fer=Pi(410, 1030, 1730, 2610, dec=.05), ferP=Pi(640, 1510, 2390, dec=.014), ferB=Pi(190, 470, 880, 1320, dec=.09), os=Pi(300, 720, 1250, dec=.012))
FAB.update(orgue=lambda: Inst(AO + 'Loud', .03, .8, .02, 'Open'), pedale=lambda: Inst(AO + 'Loud Pedal', .04, .8, .02), tubaS=lambda: Inst(B + 'Tuba/stac', .004, .25, .01), bassesT=lambda: Inst(S + 'Solo Contrabass/Trem', .1, .4, .03),
    hommes=lambda: Choeur('o', 12, .3, .8), hommesS=lambda: Choeur('o', 11, .04, .28), hommesA=lambda: Choeur('a', 11, .12, .5), gongT=lambda: Coup(ID + 'Gong 1/gong_fff.wav', ton=-5, duree=11), gongR=lambda: Coup(ID + 'Gong 1/gong_scrape_mf.wav', ton=-7, duree=6), grosse=lambda: Coup(MB + 'Bass Drum 2/bassdrum_hit_f*.wav', ton=-1, duree=2.6), enclumeG=lambda: Coup(ID + 'Anvil/*_v3*', ton=-9, duree=2.5))

# ---------- finition : plus de poids, moins d'aigus, et des harmoniques de basse pour les petits haut-parleurs ----------
def sombre(y, lufs, crete=-1.2, poids=3.5, harm=1.1, aigu=-5.5):
    n = len(y); F = np.fft.rfftfreq(n, 1 / SR); g = db(poids / (1 + (np.maximum(F, 1) / 140) ** 2) + aigu / (1 + (3200 / np.maximum(F, 1)) ** 2)); y = np.fft.irfft(np.fft.rfft(y, axis=0) * g[:, None], n, axis=0)
    X = np.fft.rfft(y, axis=0); bas = np.fft.irfft(X * (1 / (1 + (F / 120) ** 8))[:, None], n, axis=0); r = np.sqrt((bas ** 2).mean()) + 1e-9; h = np.tanh(bas / r * 1.1 + .25) * r
    H = np.fft.rfft(h, axis=0); h = np.fft.irfft(H * ((F > 1) / (1 + (130 / np.maximum(F, 1)) ** 6) / (1 + (F / 750) ** 4))[:, None], n, axis=0); y = y + h * harm; y *= db(lufs - O.sonie(y)); return O.limiteur(y, db(crete))

def petit(y):
    """volume perçu sur un haut-parleur de téléphone (rien sous 200 Hz environ), fenêtre la plus forte de 400 ms"""
    z = np.concatenate([passehaut(y, 220, 4), np.zeros((SR // 2, 2))]); return float(O.blocs(z).max())
ANCIEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'audio')
# ---------- le thème (original) : une chute, puis une réponse qui remonte sans jamais se résoudre ----------
P.AC.update({'Dm': ('D', 'D F A'), 'Bbm': ('Bb', 'Bb Db F'), 'Fm': ('F', 'F Ab C'), 'Gb': ('Gb', 'Gb Bb Db'), 'A': ('A', 'A C# E'), 'DmF': ('D', 'D F A')})
A_ = lire('D4:2.5 A3:.5 Bb3:1  Ab4:3 G4:1  F4:2 Db4:2  D4:4  D4:2.5 A3:.5 Bb3:1  Db5:3 C5:1  Bb4:1.5 Ab4:.5 F4:2  D4:4')[0]
HA = 'Dm Fm Bbm Dm Dm Bbm Fm Dm'.split()
B_ = lire('G4:2 D5:2  Db5:3 Bb4:1  A4:2 F4:1 A4:1  D5:4  Eb5:2 G5:2  F5:2 Db5:2  E5:3 D5:1  C#5:4')[0]
HB = 'Gm Bbm Dm Dm Eb Bbm A A'.split()
HR = 'Dm Dm Bbm Dm Dm Dm Gb A'.split()  # ouverture : le grondement
HD_ = HR + HA + HB
def table(M):
    p = M.piste
    p('sub', 0, -25, 0, None, 130); p('gronde', 0, -22.5, .08, 34, 2600); p('braam', 0, -22, .3, 34); p('basses', .15, -24, .15); p('ostB', .1, -23.5, .14, 45); p('ostG', .28, -24.5, .18, 60); p('ostA', -.2, -28, .24, 130)
    p('celli', .25, -23, .3); p('violons', -.3, -25, .42, 170); p('trem', -.15, -30, .5, 200); p('cors', -.28, -21.5, .42); p('trombones', .25, -21, .34); p('tuba', 0, -23, .24); p('cuivresS', .1, -22.5, .3)
    p('orgue', 0, -24.5, .5, 60); p('pedale', 0, -25, .3); p('hommes', 0, -23, .48, 70); p('choeurH', 0, -26, .55, 200); p('chant', 0, -22, .42, 80)
    p('grosse', 0, -20, .34, 30, 4200); p('toms', .1, -24, .3, 45, 5000); p('timb', -.1, -24, .32, 40); p('metal', 0, -31, .45, 180, 7000); p('fer', .15, -30, .4, 150, 5000); p('gong', -.15, -28, .45, 35); p('cloches', .2, -28, .55, 120, 5000); p('monte', 0, -30, .35, 60)
def octaves(M, piste, inst, th, m0, trs, v): [melodie(M, piste, inst, th, m0, t, v) for t in trs]
def pedales(M, H, m0, v=.6, inst='pedale', piste='pedale', bas=33): [M.jouer(piste, I(inst), (m0 + i) * 4, basse(a, bas), 4.1, v, jeu=.004) for i, a in enumerate(H)]
def riff(M, H, m0, v=.8, motif='0! 1.5! 3!', court='.5 1 2 2.5 3.5'):
    """basse qui martèle : accents irréguliers, le reste à mi-voix"""
    for i, a in enumerate(H):
        b = basse(a, 33)
        for c in motif.split(): M.jouer('gronde', I('gronde'), (m0 + i) * 4 + float(c.strip('!')), b, .42, v, jeu=.003)
        for c in court.split(): M.jouer('gronde', I('gronde'), (m0 + i) * 4 + float(c), b, .2, v * .5, jeu=.003)
def coups(M, m0, H, ts, v=.85):
    for i, a in enumerate(H):
        for t, d in ts: [M.jouer('cuivresS', I('trombonesS'), (m0 + i) * 4 + t, m, d, v) for m in (basse(a, 38), basse(a, 38) + 7 if a != 'A' else basse(a, 38) + 12, basse(a, 38) + 12)]; M.jouer('cuivresS', I('tubaS'), (m0 + i) * 4 + t, basse(a, 33), d, v)
def grandcoup(M, mes, a='Dm', v=.9, d=2.2):
    r = basse(a, 26); [M.jouer('braam', I('braam'), mes * 4, m, d, v * k, jeu=.002) for m, k in ((r, 1), (r + 12, .8), (r + 19 if a != 'A' else r + 24, .5))]; M.jouer('gong', I('gongT'), mes * 4, 0, 1, v * .8); M.jouer('grosse', I('chuteG'), mes * 4, 0, 1, v)
def elan(M, v=1):
    n = M.mes * 4; [M.jouer('timb', I('timb'), n - 3 + k * .25, 45, 1, (.25 + .055 * k) * v) for k in range(12)]; M.jouer('monte', I('aspire'), n - 4, 38, 4 * M.b / M.b, .8 * v)
def chanter(M, m0, H, v=.8, rythm=((0, .7), (1.5, .35), (2, .35), (3, .6))):
    for i, a in enumerate(H):
        for t, d in rythm: [M.jouer('chant', I('hommesS'), (m0 + i) * 4 + t, m, d, v) for m in (basse(a, 38), basse(a, 38) + 12, (voix(a, 53, 64) or [57])[0])]

def menu():  # une salle immense, vide, où quelque chose attend
    M = Morceau(60, 16); table(M); J = M.jouer; H = HA + 'Gm Bbm Dm Dm Eb Bbm Gb A'.split()
    pedales(M, H, 0, .6); tenues(M, 'orgue', 'orgue', H, 0, 50, 64, .45, 3); tenues(M, 'hommes', 'hommes', H, 0, 43, 58, .6, 3); [J('sub', I('sub'), i * 4, basse(a, 26), 3.9, .7) for i, a in enumerate(H)]
    melodie(M, 'celli', 'celli', A_, 0, -12, .6); melodie(M, 'cors', 'cors', A_, 0, -12, .3, de=4); melodie(M, 'cors', 'cors', B_, 8, -12, .6); melodie(M, 'violons', 'violons', B_, 8, 0, .45); melodie(M, 'trombones', 'trombones', B_, 8, -12, .3, de=4); tenues(M, 'choeurH', 'choeurU', H[8:], 8, 62, 76, .5, 3); tenues(M, 'trem', 'violonsT', H[:8], 0, 74, 86, .3, 2)
    for i in range(16): J('grosse', I('grosse'), i * 4, 0, 1, .7); J('grosse', I('grosse'), i * 4 + .5, 0, 1, .38)
    for b, a in ((0, 'Dm'), (8, 'Gm')): [J('braam', I('braamL'), b * 4, basse(a, 26) + k, 3, .8) for k in (0, 12)]; J('gong', I('gongD'), b * 4, 0, 1, .7)
    for b, m in ((0, 62), (4, 62), (8, 67), (12, 63)): J('cloches', I('cloches'), b * 4, m, 5, .55)
    J('metal', I('vagueL'), 32 - 4.2, 0, 1, .7); J('gong', I('gongR'), 26, 0, 1, .5); J('gong', I('gongR'), 58, 0, 1, .5); J('monte', I('aspire'), 60, 38, 4, .5); return M, -16
def arene():  # une armée qui se met en marche
    M = Morceau(80, 20); table(M); J = M.jouer; H = 'Dm Dm Bbm Dm'.split() + HA + HB
    pedales(M, H, 0, .55); riff(M, H, 0, .8, '0! 2!', '1 1.5 3 3.5'); ostinato(M, 'ostG', 'celliS', H, 0, 45, [0, None, 0, 0, 1, None, 0, 0], .5, .65); [J('sub', I('sub'), i * 4, basse(a, 26), 3.8, .7) for i, a in enumerate(H)]
    rythme(M, 'grosse', 'grosse', 0, 20, '0! 2', .85); rythme(M, 'toms', 'toms', 4, 16, '1.5 1.75 3.5!', .65); rythme(M, 'fer', 'enclumeG', 4, 16, '1 3', .45); octaves(M, 'trombones', 'trombones', A_, 4, (-12,), .75); octaves(M, 'cors', 'cors', A_, 4, (-12,), .6); melodie(M, 'cors', 'cors', B_, 12, -12, .8); melodie(M, 'violons', 'violons', B_, 12, 0, .6); melodie(M, 'celli', 'celli', B_, 12, -12, .7)
    tenues(M, 'hommes', 'hommes', H, 0, 43, 58, .65, 3); tenues(M, 'orgue', 'orgue', HB, 12, 50, 66, .5, 3); chanter(M, 0, H[:4], .7, ((0, .8), (2, .8)))
    for b, a in ((0, 'Dm'), (4, 'Dm'), (12, 'Gm')): grandcoup(M, b, a, .75)
    J('cloches', I('cloches'), 48, 67, 4, .5); elan(M, .7); return M, -14.5
def duel_calme():  # l'adversaire vous observe
    M = Morceau(96, 24); table(M); J = M.jouer; H = HD_
    pedales(M, H, 0, .5); [J('sub', I('sub'), i * 4, basse(a, 26), 3.8, .7) for i, a in enumerate(H)]; riff(M, H, 0, .55, '0! 1.5!', '2.5 3'); ostinato(M, 'ostG', 'celliS', H, 0, 45, [0, None, 0, None, 0, 1, None, 0], .5, .5); ostinato(M, 'ostB', 'bassesS', H, 0, 33, [0, None, None, 0, None, None, 0, None], .5, .6)
    for i in range(24): J('grosse', I('grosse'), i * 4, 0, 1, .7); J('grosse', I('grosse'), i * 4 + .5, 0, 1, .4)
    rythme(M, 'toms', 'toms', 8, 16, '2.5 3.75', .45); tenues(M, 'hommes', 'hommes', H, 0, 43, 57, .55, 3); tenues(M, 'trem', 'violonsT', H, 0, 74, 87, .35, 2); melodie(M, 'celli', 'celli', A_, 8, -12, .65); melodie(M, 'cors', 'cors', B_, 16, -12, .5); tenues(M, 'orgue', 'orgue', HB, 16, 50, 64, .4, 3)
    for b, a in ((0, 'Dm'), (8, 'Dm'), (16, 'Gm')): [J('braam', I('braamL'), b * 4, basse(a, 26) + k, 3.5, .8) for k in (0, 12)]; J('gong', I('gongD'), b * 4, 0, 1, .6)
    for b in (4, 12, 20): J('gong', I('gongR'), b * 4, 0, 1, .5)
    J('cloches', I('cloches'), 0, 62, 5, .4); elan(M, .5); return M, -14
def duel_combat():
    M = Morceau(96, 24); table(M); J = M.jouer; H = HD_
    pedales(M, H, 0, .6); [J('sub', I('sub'), i * 4, basse(a, 26), 3.8, .8) for i, a in enumerate(H)]; riff(M, H, 0, .9); ostinato(M, 'ostG', 'celliS', H, 0, 45, [0, 0, 0, 0, 1, 0, 0, 0], .25, .8); ostinato(M, 'ostB', 'bassesS', H, 0, 33, [0] * 8, .5, .85); ostinato(M, 'ostA', 'altosS', H[8:], 8, 57, [0, 0, 1, 0, 2, 0, 1, 0], .25, .65)
    rythme(M, 'grosse', 'grosse', 0, 24, '0! 1.5 3!', .9); rythme(M, 'grosse', 'chuteP', 0, 24, '0! 1.5 3!', .7); rythme(M, 'toms', 'toms', 0, 24, '.75 1 2! 2.25 2.5 3.5 3.75!', .75); rythme(M, 'fer', 'enclumeG', 8, 16, '2!', .6)
    coups(M, 0, HR, ((0, .35), (1.5, .35), (3, .5))); chanter(M, 4, HR[4:], .8); octaves(M, 'trombones', 'trombones', A_, 8, (-12, -24), .9); octaves(M, 'cors', 'cors', A_, 8, (0, -12), .85); melodie(M, 'tuba', 'tuba', A_, 8, -24, .8)
    melodie(M, 'violons', 'violons', B_, 16, 0, .85); octaves(M, 'cors', 'cors', B_, 16, (-12,), .95); melodie(M, 'trombones', 'trombones', B_, 16, -12, .8); tenues(M, 'orgue', 'orgue', HB, 16, 50, 69, .7, 4); tenues(M, 'hommes', 'hommesA', H, 0, 43, 60, .75, 4); tenues(M, 'choeurH', 'choeurA', HB, 16, 62, 77, .65, 3)
    for i, a in enumerate(H): J('timb', I('timb'), i * 4, {2: 50, 10: 46, 5: 41, 7: 43, 3: 51, 6: 42, 9: 45}[basse(a) % 12], 2, .8)
    for b in (0, 4, 8, 12, 16, 20): grandcoup(M, b, H[b], .95 if b % 8 == 0 else .7, 1.8)
    for b in (8, 16): J('metal', I('vague'), b * 4 - 2.45, 0, 1, .8); J('monte', I('aspire'), b * 4 - 4, 38, 4, .8)
    for b in (0, 8, 16): J('metal', I('crash'), b * 4, 0, 1, .8)
    elan(M); return M, -11.8
def duel_danger():  # l'ombre est là
    M = Morceau(96, 24); table(M); J = M.jouer; H = HD_
    pedales(M, H, 0, .8); [J('sub', I('sub'), i * 4, basse(a, 26), 3.8, .9) for i, a in enumerate(H)]; riff(M, H, 0, .95, '0! .75! 1.5! 2.5! 3!', '.5 1 2 3.5'); ostinato(M, 'ostG', 'celliS', H, 0, 45, [0, 0, 1, 0, 0, 0, 2, 1], .25, .9); ostinato(M, 'ostB', 'bassesS', H, 0, 33, [0] * 8, .25, .85); ostinato(M, 'ostA', 'altosS', H, 0, 57, [2, 1, 0, 1], .25, .75)
    rythme(M, 'grosse', 'grosse', 0, 24, '0! .75 1.5! 2.5 3!', .95); rythme(M, 'grosse', 'chuteP', 0, 24, '0! 1.5! 3!', .8); rythme(M, 'toms', 'toms', 0, 24, '.5 .75 1! 1.75 2! 2.25 2.75 3.25 3.5! 3.75', .8); rythme(M, 'fer', 'enclumeG', 0, 24, '1 3!', .6); tenues(M, 'trem', 'violonsT', H, 0, 74, 89, .7, 3)
    chanter(M, 0, H[:16], .9); octaves(M, 'trombones', 'trombones', A_, 0, (-24,), .9); octaves(M, 'trombones', 'trombones', A_, 8, (-12, -24), .95); octaves(M, 'cors', 'cors', A_, 8, (0, -12), .95); melodie(M, 'tuba', 'tuba', A_, 8, -24, .9); coups(M, 0, HR, ((0, .35), (1.5, .35), (3, .5)), .9)
    melodie(M, 'violons', 'violons', B_, 16, 0, .95); octaves(M, 'cors', 'cors', B_, 16, (0, -12), .95); melodie(M, 'trombones', 'trombones', B_, 16, -12, .9); tenues(M, 'orgue', 'orgue', H, 0, 50, 72, .85, 4); tenues(M, 'hommes', 'hommesA', HB, 16, 43, 60, .9, 4); tenues(M, 'choeurH', 'choeurA', H[8:], 8, 62, 79, .8, 3)
    for i, a in enumerate(H): [J('timb', I('timb'), i * 4 + t, {2: 50, 10: 46, 5: 41, 7: 43, 3: 51, 6: 42, 9: 45}[basse(a) % 12], 2, .85) for t in (0, 1.5, 3)]
    for b in range(0, 24, 2): grandcoup(M, b, H[b], .95 if b % 4 == 0 else .65, 1.6); J('cloches', I('cloches'), b * 4, 62 if H[b] in ('Dm', 'Gm') else 64 if H[b] == 'A' else 67 if H[b] == 'Eb' else 65, 4, .7)
    for b in (0, 8, 16): J('metal', I('crash'), b * 4, 0, 1, .9)
    for b in (8, 16): J('monte', I('aspire'), b * 4 - 4, 38, 4, .9); J('metal', I('vague'), b * 4 - 2.45, 0, 1, .8)
    elan(M); return M, -11.5
P_MUS = dict(menu=menu, arene=arene, duel_calme=duel_calme, duel_combat=duel_combat, duel_danger=duel_danger)

# ---------- effets : f(e, i), i = instant de l'impact attendu par l'animation ----------
def T(e):
    table(e.M); p = e.M.piste
    for n, l, r, hp, lp in (('c', -20, .05, 110, 9000), ('f', -23, .22, 120, 7000), ('imp', -17.5, .16, 28, None), ('impG', -16.5, .34, 28, None), ('nrj', -23, .32, 70, 5200), ('m', -22, .25, 50, 6000), ('u', -20, 0, 90, None), ('voix', -22, .45, 70, None)): p(n, 0, l, r, hp, lp)
def brm(e, t, r, d, v=.9, q=7): [e.j('braam', 'braam', t, m, d, v * k) for m, k in ((r, 1), (r + 12, .8), (r + 12 + q, .55))]
def boum(e, t, v=1, gros=True): e.j('impG' if gros else 'imp', 'chuteG' if gros else 'chute', t, v=v); e.j('grosse', 'grosse', t, v=v * .9)
def voixh(e, t, notes, d, v=.9): e.acc('voix', 'hommesS' if d < .6 else 'hommesA', t, notes, d, v)
def cuiv(e, t, notes, d, v=.9): e.acc('trombones', 'trombones' if d > .45 else 'trombonesS', t, notes, d, v)
def gravats(e, t, n=9, d=.6, v=.9):
    e.j('c', 'roche', t, d=d, v=v)
    for k in range(n): e.j('f', ('os', 'ferB', 'os')[k % 3], t + d * (k / n) ** 1.4, v=v * (1 - .07 * k))
def s_normal(e, i): e.j('c', 'cuir', 0, d=.12, v=.5); boum(e, i, .9, False); e.j('f', 'ferB', i, v=.7); cuiv(e, i, (38, 45), .5, .8); e.j('m', 'gronde', i, 38, .6, .9)
def s_speciale(e, i): e.j('nrj', 'aspire', 0, 45, i, .9); boum(e, i, .95); brm(e, i, 38, .7, .7); voixh(e, i, (50, 57), .5, .7); e.j('nrj', 'raleM', i, 50, .9, .5)
def s_tombe(e, i): e.j('gong', 'gongR', 0, v=.9); e.j('nrj', 'raleG', 0, 45, i + .5, .7); boum(e, i, .85); voixh(e, i, (38, 44, 50), 1.6, .9); e.acc('celli', 'celliT', i, (50, 51), 1.6, .6)
def s_grand(e, i):
    e.j('nrj', 'aspire', 0, 38, i, 1); [e.j('timb', 'timb', k * i / 8, 45, .3, .25 + .08 * k) for k in range(8)]; boum(e, i, 1); brm(e, i, 26, 1.6, 1); cuiv(e, i, (38, 50, 53), 1.7, .95); voixh(e, i, (38, 50, 57), 1.7, .9); e.j('gong', 'gongT', i, v=.9); boum(e, i + .62, .7, False); e.j('orgue', 'orgue', i, 50, 2.2, .7)
def s_fusion(e, i):  # deux lignes s'enroulent et s'écrasent l'une dans l'autre
    p = i / 10; e.suite('ostG', 'celliS', 0, (38, 41, 40, 44, 43, 46, 45, 49, 48, 50), p, .12, .95); e.suite('ostA', 'altosS', 0, (74, 70, 72, 68, 69, 65, 66, 63, 64, 62), p, .1, .9); e.j('nrj', 'aspire', 0, 38, i, 1); boum(e, i, 1); brm(e, i, 26, 1.1, 1); cuiv(e, i, (38, 50, 57), 1.1, .95); voixh(e, i, (50, 53, 57), 1, .85)
    brm(e, i + 1.1, 34, 1.7, .9, 7); cuiv(e, i + 1.1, (46, 53, 58), 1.8, .9); voixh(e, i + 1.1, (46, 53, 61), 1.8, .85); boum(e, i + 1.1, .75, False); e.j('gong', 'gongT', i, v=.9)
def s_synchro(e, i):  # des anneaux de métal qui s'alignent
    for k in range(4): e.j('f', 'fer', k * i / 4.5, v=.6 + .1 * k); e.j('m', 'gronde', k * i / 4.5, 38 + 3 * k, .16, .8)
    e.j('nrj', 'aspireS', 0, 0, i, .9); boum(e, i, .95); brm(e, i, 38, 1.4, .85); e.acc('cors', 'cors', i, (57, 62, 65), 1.6, .95); voixh(e, i, (57, 62), 1.6, .8); e.j('orgue', 'orgue', i, 62, 2, .7); e.j('orgue', 'orgue', i, 50, 2, .7); e.j('metal', 'crash', i, v=.7)
def s_xyz(e, i):  # tout est aspiré, silence, puis le gouffre s'ouvre
    e.j('nrj', 'raleG', 0, 57, i * .9, .8); e.suite('ostG', 'celliS', 0, (62, 58, 57, 53, 50, 46, 45, 41, 38), i / 10, .12, .95); e.j('nrj', 'aspire', 0, 33, i * .93, 1); boum(e, i, 1); brm(e, i, 26, 2.2, 1, 6); voixh(e, i, (38, 44, 50), 2.2, .95); cuiv(e, i, (38, 44), 2, .95); e.j('gong', 'gongT', i, v=1); e.j('nrj', 'raleG', i + .3, 45, 2.4, .6)
def s_lien(e, i):  # des chaînes qui se tendent
    for k in range(3): t = i * k / 3 + .01; e.j('f', 'enclumeG', t, v=.6 + .12 * k); e.j('m', 'gronde', t, 38 + (0, 3, 6)[k], .16, .9); e.j('imp', 'chuteP', t, v=.7)
    boum(e, i, .95); e.j('f', 'enclumeG', i, v=1); brm(e, i, 38, 1.2, .9); cuiv(e, i, (38, 45, 53), 1.3, .9); voixh(e, i, (50, 57), 1.2, .8); e.suite('f', 'fer', i + .15, (0, 0, 0, 0), .11, .1, .5, 0)
def s_rituel(e, i):  # une incantation dans une crypte
    for k in range(3): voixh(e, .02 + k * i / 3, (38, 45, 50 + k), .16, .7 + .1 * k); e.j('grosse', 'grosse', .02 + k * i / 3, v=.7)
    boum(e, i, .95); e.j('cloches', 'cloches', i, 62, 4, .9); [e.j('orgue', 'orgue', i, m, 2.8, .9) for m in (50, 57, 62, 65)]; e.j('pedale', 'pedale', i, 38, 2.8, .9); voixh(e, i, (38, 50, 53), 1.2, .9); voixh(e, i + 1.3, (46, 53, 58), 1.6, .85); boum(e, i + 1.3, .6, False)
def s_debut(e, i):
    e.j('nrj', 'aspire', 0, 38, i, 1); [e.j('timb', 'timb', .3 + k * (i - .3) / 10, 45, .3, .2 + .075 * k) for k in range(10)]; e.j('gong', 'gongR', 0, v=.7); boum(e, i, 1); brm(e, i, 26, 1.4, 1); e.j('gong', 'gongT', i, v=1); [e.j('orgue', 'orgue', i, m, 3, .8) for m in (50, 57, 62)]
    for t, m, d in ((0, 50, 1.1), (1.15, 45, .22), (1.4, 46, .35), (1.8, 56, 1.8)): cuiv(e, i + t, (m, m - 12), d, .95); e.j('cors', 'cors', i + t, m, d, .9); voixh(e, i + t, (m, m + 0), max(.3, d), .7)
    boum(e, i + 1.8, .8, False); brm(e, i + 1.8, 29, 1.4, .8, 7)
def s_victoire(e, i):  # le trône est à toi
    e.j('nrj', 'aspire', 0, 38, i, .9); boum(e, i, 1); brm(e, i, 26, 1, .9)
    for t, H, d in ((0, (38, 45, 50, 53), .9), (.95, (34, 46, 53, 58), .9), (1.9, (38, 45, 50, 54, 57), 2.4)): cuiv(e, i + t, H[:3], d, .95); e.acc('cors', 'cors', i + t, H[-2:], d, .95); voixh(e, i + t, H[-3:], d, .9); [e.j('orgue', 'orgue', i + t, m + 12, d, .8) for m in H[-3:]]; e.j('grosse', 'grosse', i + t, v=.95); e.j('timb', 'timb', i + t, H[0] + (12 if H[0] == 34 else 0), 2, .85)
    brm(e, i + 1.9, 26, 2, .8, 7); e.j('metal', 'crash', i + 1.9, v=.8); e.j('gong', 'gongT', i + 1.9, v=.7)
def s_defaite(e, i):
    e.j('gong', 'gongR', 0, v=.8); e.acc('celli', 'celliT', 0, (50, 51), i, .7); e.suite('cors', 'cors', .1, (53, 51, 50), .45, .45, .7, 0); boum(e, i, .95); e.j('cloches', 'cloches', i, 62, 4.5, .9); voixh(e, i, (38, 41, 45), 1.9, .8)
    for t, m, d in ((0, 50, .9), (.95, 49, .9), (1.9, 45, 2.2)): e.j('celli', 'celli', i + t, m, d, .85); e.j('cors', 'cors', i + t, m, d, .7); e.j('pedale', 'pedale', i + t, m - 12, d, .7)
    boum(e, i + 1.9, .6, False); brm(e, i + 1.9, 33, 1.6, .5, 7)
def s_nul(e, i): boum(e, .05, .7, False); brm(e, .05, 38, .5, .7, 6); boum(e, i, .95); brm(e, i, 37, 1.6, .9, 6); voixh(e, i, (49, 55), 2, .8); e.j('cloches', 'cloches', i, 61, 3, .6)
EVE = dict(sum_normal=s_normal, sum_special=s_speciale, monster_appear=s_tombe, sum_big=s_grand, sum_fusion=s_fusion, sum_synchro=s_synchro, sum_xyz=s_xyz, sum_link=s_lien, sum_ritual=s_rituel, duel_start=s_debut, victory=s_victoire, defeat=s_defaite, draw_game=s_nul)
ui = BR.ui
def b_detruit(e): boum(e, .005, .9, False); gravats(e, .008, 10, .6); e.j('nrj', 'rale', .01, 50, .6, .5)
def b_epique(e): e.j('nrj', 'aspire', 0, 38, 1.02, 1); [e.j('timb', 'timb', k * .125, 45, .3, .25 + .08 * k) for k in range(8)]; boum(e, 1.02, 1); gravats(e, 1.03, 14, 1.2); brm(e, 1.02, 26, 1.6, 1, 6); voixh(e, 1.02, (38, 44, 50), 1.6, .9); e.j('gong', 'gongT', 1.02, v=1)
def b_masse(e): e.j('nrj', 'aspire', 0, 33, 1.2, 1); [(boum(e, 1.2 + t, 1 - t / 3), gravats(e, 1.2 + t, 9, .7)) for t in (0, .28, .6)]; brm(e, 1.2, 26, 2, 1, 6); voixh(e, 1.2, (38, 45, 50), 2, .9); e.j('gong', 'gongT', 1.2, v=1)
def b_choc(e): boum(e, .015, 1); e.j('f', 'enclumeG', .015, v=1); e.j('f', 'fer', .015, v=.8); gravats(e, .02, 7, .4); cuiv(e, .015, (38, 45), .3, .9)
def b_direct(e): boum(e, .02, 1); brm(e, .02, 26, .9, 1, 6); voixh(e, .02, (38, 50), .8, .9); gravats(e, .03, 9, .8); boum(e, .26, .7, False); cuiv(e, .02, (38, 44), .8, .95)
def b_pv(e): [(e.j('f', 'ferP' if k % 2 else 'os', k * .06, v=.9 - .05 * k), e.j('m', 'gronde', k * .06, m, .05, .7)) for k, m in enumerate((62, 60, 57, 53, 50, 48, 45, 41, 38))]
EFF = dict(
    ui_click=ui(('u', 'os', 0, 0, 1, .9)), ui_click_main=ui(('u', 'ferB', 0, 0, 1, .9), ('imp', 'chuteP', 0, 0, 1, .8), ('m', 'gronde', .005, 45, .25, .7)), ui_hover=ui(('u', 'ferP', 0, 0, 1, .7)), ui_back=ui(('u', 'os', 0, 0, 1, .9)),
    ui_confirm=ui(('u', 'ferB', 0, 0, 1, .7), ('m', 'gronde', 0, 45, .1, .8), ('m', 'gronde', .11, 50, .5, .9), ('f', 'fer', .11, 0, 1, .7)), ui_error=ui(('m', 'gronde', 0, 39, .1, .9), ('m', 'gronde', .12, 38, .16, .9), ('u', 'ferB', 0, 0, 1, .8)),
    ui_notify=ui(('cloches', 'cloches', 0, 74, 1.4, .8), ('m', 'gronde', 0, 50, .3, .6), ('cloches', 'cloches', .16, 77, 1.4, .7)), ui_open=ui(('c', 'cuirM', 0, 0, .18, .7), ('m', 'gronde', .05, 45, .35, .7)), ui_close=ui(('c', 'cuir', 0, 0, .16, .7), ('u', 'ferB', .12, 0, 1, .8)),
    ui_select=ui(('u', 'ferP', 0, 0, 1, .8), ('m', 'gronde', .003, 50, .2, .6)), ui_tab=ui(('u', 'os', 0, 0, 1, .8), ('u', 'ferP', .012, 0, 1, .4)), ui_scroll=ui(('u', 'ferP', 0, 0, 1, .6)), ui_toggle_on=ui(('u', 'os', 0, 0, 1, .7), ('u', 'fer', .045, 0, 1, .8)), ui_toggle_off=ui(('u', 'fer', 0, 0, 1, .6), ('u', 'os', .045, 0, 1, .9)),
    card_draw=ui(('c', 'cuirM', 0, 0, .15, .9), ('c', 'cuirS', .09, 0, .2, .5), ('imp', 'chuteP', .1, 0, 1, .4)), card_to_hand=ui(('c', 'cuirS', 0, 0, .2, .9), ('m', 'gronde', .12, 50, .3, .6), ('f', 'ferP', .14, 0, 1, .5)), card_select=ui(('u', 'os', 0, 0, 1, .6), ('c', 'cuirS', 0, 0, .05, .5)), card_move=ui(('c', 'cuirS', 0, 0, .22, .9)),
    card_place=ui(('c', 'cuir', 0, 0, .1, .5), ('imp', 'chuteP', .087, 0, 1, 1), ('u', 'ferB', .087, 0, 1, .7)), card_gy=ui(('c', 'souffleB', 0, 0, .5, .8), ('imp', 'chute', .25, 0, 1, .7), ('voix', 'hommesS', .25, 38, .5, .6), ('voix', 'hommesS', .25, 44, .5, .5)),
    card_banish=ui(('nrj', 'raleM', 0, 45, .35, .8), ('nrj', 'raleG', .3, 57, 1.5, .9), ('c', 'souffle', 0, 0, .4, .7), ('imp', 'chute', .34, 0, 1, .8), ('voix', 'hommesS', .34, 44, .6, .6)), card_destroy=b_detruit, card_flip_up=ui(('c', 'cuirM', 0, 0, .13, .9), ('imp', 'chuteP', .1, 0, 1, .5), ('f', 'ferP', .1, 0, 1, .6)), card_flip_down=ui(('c', 'cuir', 0, 0, .14, .8), ('u', 'os', .125, 0, 1, .8)),
    card_activate=ui(('c', 'cuirM', 0, 0, .14, .5), ('nrj', 'raleM', .06, 45, .7, .8), ('m', 'gronde', .12, 38, .5, .8), ('f', 'fer', .12, 0, 1, .5)), card_equip=ui(('f', 'enclumeG', .005, 0, 1, .8), ('u', 'ferB', .005, 0, 1, .9), ('m', 'gronde', .09, 45, .5, .8)), card_remove=ui(('c', 'souffle', 0, 0, .3, .9), ('nrj', 'rale', .12, 53, .5, .6)),
    card_shuffle=lambda e: [e.j('c', 'cuirS' if k % 2 else 'cuir', k * .055 + .008 * (k % 3), d=.07, v=.55 + .4 * (k in (6, 7))) for k in range(11)], card_to_deck=ui(('c', 'cuir', 0, 0, .2, .8), ('u', 'os', .19, 0, 1, .7)), card_reveal=ui(('c', 'cuirM', 0, 0, .2, .5), ('imp', 'chute', .2, 0, 1, .7), ('braam', 'braam', .2, 38, .5, .7), ('braam', 'braam', .2, 50, .5, .6), ('f', 'fer', .2, 0, 1, .6)),
    atk_declare=lambda e: (boum(e, .01, .9, False), cuiv(e, .01, (38, 45), .25, .95), cuiv(e, .2, (44, 51), .3, .95), e.j('f', 'enclumeG', .01, v=.7), e.j('m', 'gronde', .01, 38, .5, .9)), atk_launch=lambda e: (e.j('nrj', 'raleM', 0, 38, .5, .9), e.j('c', 'souffle', 0, d=.45, v=1), e.j('imp', 'chuteP', .02, v=.7)), atk_energy=lambda e: (e.j('nrj', 'raleM', 0, 45, .8, 1), e.j('nrj', 'aspireS', 0, 0, .6, .7)),
    atk_clash=b_choc, atk_destroy=lambda e: (b_detruit(e), e.j('f', 'enclumeG', .005, v=.7)), atk_direct=b_direct, atk_effect=ui(('nrj', 'raleM', 0, 50, .6, .9), ('f', 'fer', .01, 0, 1, .7), ('imp', 'chuteP', .01, 0, 1, .7)), atk_negate=ui(('f', 'enclumeG', .005, 0, 1, 1), ('imp', 'chute', .01, 0, 1, .7), ('nrj', 'rale', .01, 53, .7, .8)),
    dmg_small=ui(('imp', 'chute', .005, 0, 1, .9), ('grosse', 'grosse', .005, 0, 1, .8), ('u', 'ferB', .005, 0, 1, .6)), dmg_big=lambda e: (boum(e, .01, 1), brm(e, .01, 26, .8, 1, 6), cuiv(e, .01, (38, 44), .7, .95), boum(e, .24, .75, False), voixh(e, .01, (38, 50), .8, .8), e.j('nrj', 'raleG', .05, 50, 1.4, .6)), battle_end=ui(('grosse', 'grosse', .06, 0, 1, .8), ('gong', 'gongD', .02, 0, 1, .8), ('voix', 'hommesA', .06, 38, 1, .7), ('voix', 'hommesA', .06, 45, 1, .7)),
    lp_down=b_pv, lp_up=lambda e: (e.suite('m', 'gronde', 0, (38, 45, 50, 53, 57), .06, .25, .9), voixh(e, .26, (50, 57), .5, .7), e.j('f', 'fer', .26, v=.5)), destroy_epic=b_epique, mass_destroy=b_masse,
    act_spell=lambda e: (e.j('nrj', 'aspire', 0, 45, .44, .8), e.j('nrj', 'raleM', .1, 50, .9, .7), e.j('imp', 'chute', .44, v=.9), voixh(e, .44, (50, 57, 62), .9, .85), e.j('orgue', 'orgue', .44, 50, 1, .6), e.j('orgue', 'orgue', .44, 57, 1, .6), e.j('m', 'gronde', .44, 38, .8, .8)),
    act_trap=lambda e: (e.j('f', 'enclumeG', .005, v=1), e.j('u', 'ferB', .005, v=1), boum(e, .01, .95, False), brm(e, .01, 38, .5, .9, 6), e.j('nrj', 'raleG', .08, 57, 1.2, .8), voixh(e, .1, (44, 50), .5, .6)),
    act_effect=lambda e: (e.j('nrj', 'raleM', 0, 38, .5, .9), e.j('imp', 'chute', .11, v=.9), voixh(e, .11, (38, 50), .5, .8), cuiv(e, .11, (38, 45), .4, .8), e.j('m', 'gronde', .11, 38, .7, .8)),
    chain_link=ui(('f', 'enclumeG', .005, 0, 1, .8), ('u', 'fer', .005, 0, 1, .8), ('imp', 'chuteP', .005, 0, 1, .6), ('u', 'ferB', .09, 0, 1, .7), ('m', 'gronde', .09, 45, .35, .7)), chain_resolve=lambda e: (e.j('nrj', 'rale', 0, 57, .6, .8), e.j('imp', 'chute', .06, v=.8), voixh(e, .06, (45, 50), .5, .7)),
    negate=lambda e: (e.j('f', 'enclumeG', .005, v=1), boum(e, .01, .9, False), e.j('nrj', 'raleG', .02, 62, 1, 1), brm(e, .01, 37, .4, .8, 6)))
rm = lambda z: np.sqrt(np.convolve((z ** 2).mean(1), np.ones(441) / 441, 'same'))
def ecrit(y, f): m = lameenc.Encoder(); m.set_bit_rate(128); m.set_in_sample_rate(SR); m.set_channels(2); m.set_quality(2); m.silence(); open(f, 'wb').write(bytes(m.encode((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()) + m.flush()))
def bandes(y): X = np.abs(np.fft.rfft(y.mean(1))) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); return [int(round(100 * X[(f >= a) & (f < b)].sum() / X.sum())) for a, b in ((20, 90), (90, 250), (250, 1000), (1000, 4000), (4000, 16000))]
def fais(n, d):
    O.R = np.random.default_rng(1996)
    if n in P_MUS:
        M, l = P_MUS[n](); y = sombre(M.mixer(l), l); P.mp3(y, f'{d}/{n}.mp3', 144); q = [round(O.sonie(y[int(k * len(y) / 8):int((k + 1) * len(y) / 8)]), 1) for k in range(8)]
        return f'{n}: {M.N}/{SR} = {M.N / SR:.4f} s, {O.sonie(y):.1f} LUFS, téléphone {petit(y):.1f} (ancien {petit(O.sf.read(f'{ANCIEN}/music/sceau/{n}.mp3', always_2d=True)[0]):.1f}), raccord {np.abs(y[0] - y[-1]).max():.3f}, bandes% {bandes(y)}, intensité {q}'
    ev = n in EVE; e = EV.Ev(); e.M = Morceau(60, 3) if ev or BR.B[n][0] >= 3 else Morceau(60, 2); T(e)
    if ev: _, i, duree, l = EV.EVENEMENTS[n]; EVE[n](e, i)
    else: duree, cible, _ = BR.B[n]; EFF[n](e); i = None; l = -16
    y = sombre(e.M.mixer(-16, 6, ev), -16, 8, -5, 2.2); a = int((EV.PRE + (.025 if ev else .023 if n in ('card_place', 'card_gy') else -.003)) * SR); y = y[a:a + int(duree * SR)].copy(); k = 88; y[:k] *= np.linspace(0, 1, k)[:, None]; k = int(min(1.4, duree * .45) * SR); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
    vieux = petit(O.sf.read(f'{ANCIEN}/sceau/{n}.mp3', always_2d=True)[0]); y *= db(vieux - 1 - petit(y)); c = np.abs(y).max()  # même force que l'ancien son sur un téléphone, à 1 dB près
    if c > .87: y = O.limiteur(np.concatenate([y, np.zeros((400, 2))]), .85)[:len(y)]
    ecrit(y, f'{d}/{n}.mp3'); w = rm(y); m = ''
    if ev: fx = [w[int((t + .03) * SR)] - w[int(max(0, t - .02) * SR)] for t in np.arange(max(0, i - .3), i + .3, .005)]; m = f' impact {i} mesuré {max(0, i - .3) + np.argmax(fx) * .005 + .025:.2f}'
    return f'{n}: {duree} s, crête {np.abs(y).max():.2f} (avant {c:.1f}), téléphone {petit(y):.1f} (ancien {vieux:.1f}), bandes% {bandes(y)}{m}'
if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True)
    for n in sys.argv[2:] or [*EVE, *EFF, *P_MUS]: print(fais(n, d), flush=True)

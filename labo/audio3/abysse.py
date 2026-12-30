# « Le Trône d'Ombre », version 2 : chaque effet a sa propre idée et suit les instants des scènes de js/sim/b3d.js. Vrais enregistrements libres (FSD50K, CC0, choisis avec sfx-skill) + cristal, souffle et lumière synthétisés. Musiques sombres et douces.
# Usage : VERSUS_ECH=…/ech VERSUS_CC0=…/cc0 python3 abysse.py <sortie> [nom…]
import sys, os, glob, numpy as np
import ombre as N, orchestre as O, partitions as P, bruitages as BR, evenements as EV
from orchestre import SR, signal, Morceau, db
from partitions import I, voix, basse, rythme, tenues, ostinato, melodie, lire
CC0 = os.environ.get('VERSUS_CC0', '/home/claude/son/cc0')
FIC = {os.path.splitext(os.path.basename(f))[0]: f for f in glob.glob(CC0 + '/**/*.wav', recursive=True)}
class Vrai:
    """extrait d'un enregistrement : deb = instant de l'attaque, ton = demi-tons (négatif = plus lent et plus grave), env = envers"""
    def __init__(s, id, deb, dur, ton=0, sat=0, bas=0, haut=0, env=False, att=.002): s.a = (str(id), deb, dur, ton, sat, bas, haut, env, att); s.c = None
    def note(s, m, d, v, decal=0):
        if s.c is None:
            id, deb, dur, ton, sat, bas, haut, env, att = s.a; x, sr = O.sf.read(FIC[id], always_2d=True); x = x.mean(1); x = x[max(0, int((deb - .004) * sr)):int((deb + dur) * sr)]
            k = 2 ** (ton / 12) * sr / SR; n = int(len(x) / k) - 2; y = np.interp(np.arange(n) * k, np.arange(len(x)), x)
            y = np.stack([y, np.interp(np.arange(n) * k * 1.004, np.arange(len(x)), x)], 1)  # les deux oreilles à peine décalées : plus large
            if bas: y = N.passehaut(y, bas)
            if haut: y = N.passebas(y, haut)
            y /= np.abs(y).max() + 1e-9
            if sat: y = np.tanh(y * sat) / np.tanh(sat)
            a = max(2, int(att * SR)); f = max(2, int(min(.45, .35 * n / SR) * SR)); y[:a] *= np.linspace(0, 1, a)[:, None]; y[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None] ** 2
            s.c = ((y[::-1] if env else y) * .6).astype('float32')
        y = s.c * v
        if d and d < len(y) / SR - .02: y = y[:int(d * SR)].copy(); f = min(len(y), int(.08 * SR)); y[-f:] *= np.linspace(1, 0, f)[:, None]
        return y
V = Vrai
GAMME = [62, 65, 69, 72, 74, 76, 77, 81]  # ré mineur 9 : tout ce qui brille chante dans cet accord
class Cristal:
    """verre frappé : partiels presque harmoniques, l'aigu s'éteint avant le corps"""
    def __init__(s, dec=1.1, dur=.5, desac=0): s.p = (dec, dur, desac); s.c = {}
    def note(s, m, d, v, decal=0):
        if m not in s.c:
            dec, dur, des = s.p; n = int(dec * 3.2 * SR); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12); y = np.zeros((n, 2))
            for k, (r, a) in enumerate(((1, 1), (2.002, .45), (3.01, .28 * dur * 2), (4.17, .2 * dur * 2), (5.43, .12 * dur * 2), (6.8, .07 * dur * 2))):
                if f * r > 15000: break
                for c in (0, 1): y[:, c] += a * np.sin(2 * np.pi * f * r * (1 + (c - .5) * .0016 + des * .012 * (k % 2)) * t + k + c) * np.exp(-t * (1 + .75 * k) / dec)
            y += np.random.default_rng(3).normal(0, 1, (n, 2)) * np.exp(-t / .003)[:, None] * .12; s.c[m] = (y * np.clip(t / .0015, 0, 1)[:, None] / np.abs(y).max() * .5).astype('float32')
        return s.c[m] * v
class Poudre:
    """poussière de lumière : des dizaines de grains de verre, qui montent (sens 1) ou retombent (-1)"""
    def __init__(s, n=46, sens=1, oct=2): s.p = (n, sens, oct)
    def note(s, m, d, v, decal=0):
        n, sens, o = s.p; N_ = int((d + .35) * SR); y = np.zeros((N_, 2)); r = O.R
        for k in range(n):
            u = (k + r.uniform()) / n; w = u if sens > 0 else 1 - u; f = 440 * 2 ** ((GAMME[int(np.clip(w * 5 + r.uniform(0, 3), 0, 7))] + 12 * o - 69) / 12) * r.uniform(.997, 1.003); g = int(.16 * SR); t = np.arange(g) / SR; q = np.sin(2 * np.pi * f * t) * np.exp(-t / r.uniform(.02, .06)) * np.clip(t / .001, 0, 1) * r.uniform(.3, 1) * np.sin(np.pi * min(1, u * 1.1 + .08)) ** .7
            i = int(u * d * SR); p = r.uniform(.1, .9); y[i:i + g] += q[:, None] * [np.cos(p * 1.57), np.sin(p * 1.57)]
        return y / (np.abs(y).max() + 1e-9) * .5 * v
class Balai:
    """souffle net et brillant dont la couleur va de f0 à f1 ; pic = moment le plus fort (0 à 1)"""
    def __init__(s, f0, f1, pic=.6, larg=2.2): s.p = (f0, f1, pic, larg)
    def note(s, m, d, v, decal=0):
        f0, f1, pic, l = s.p; n = int(d * SR); u = np.arange(n) / n; x = O.R.normal(0, 1, (n, 2)); fr = f0 * (f1 / f0) ** u; y = N.balaye(x, fr * l ** .5, u) - N.balaye(x, fr / l ** .5, u); e = np.where(u < pic, (u / pic) ** 2, ((1 - u) / (1 - pic + 1e-6)) ** 1.6); y *= e[:, None]; k = min(n, 200); y[-k:] *= np.linspace(1, 0, k)[:, None]; return y / (np.abs(y).max() + 1e-9) * .5 * v
class Nappe:
    """halo : voix de scies très douces qui s'épanouissent"""
    def __init__(s, fc=1500, att=.08, rel=.9): s.p = (fc, att, rel); s.c = {}
    def note(s, m, d, v, decal=0):
        k = (m, round(d, 2))
        if k not in s.c:
            fc, at, rel = s.p; n = int((d + rel) * SR); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12); y = np.stack([sum(N.scie(f * 2 ** (x / 1200), t, .13 * j + .4 * c) for j, x in enumerate((-9, -4, 3, 8))) for c in (0, 1)], 1); y = N.passebas(y, fc, 2); e = np.clip(t / at, 0, 1) ** 1.5 * np.clip((d + rel - t) / rel, 0, 1) ** 2; s.c[k] = (y * e[:, None] * .09).astype('float32')
        return s.c[k] * v
class Rayon:
    """colonne de lumière : attaque franche, éclat qui se referme"""
    def __init__(s, haut=6500, dec=.5): s.p = (haut, dec); s.c = {}
    def note(s, m, d, v, decal=0):
        if m not in s.c:
            h_, dec = s.p; n = int(dec * 4 * SR); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12); y = np.stack([sum(N.scie(f * q * 2 ** (x / 1200), t, .2 * j + .3 * c) for j, (q, x) in enumerate(((1, -7), (1, 6), (1.5, 2), (2, -4), (3, 5)))) for c in (0, 1)], 1); y = N.balaye(y, 250 + h_ * np.exp(-t / (dec * .45)), t) * np.exp(-t / dec)[:, None] * np.clip(t / .003, 0, 1)[:, None]; s.c[m] = (y / np.abs(y).max() * .5).astype('float32')
        return s.c[m] * v
class Torsion:
    """métal tordu : deux notes à un triton qui glissent vers le bas, battement rauque"""
    def __init__(s, chute=-7, r=1.414): s.p = (chute, r)
    def note(s, m, d, v, decal=0):
        ch, r = s.p; n = int(d * SR); t = np.arange(n) / SR; u = t / d; f = 440 * 2 ** ((m - 69 + ch * u ** 1.4) / 12); y = np.zeros((n, 2))
        for c in (0, 1):
            ph = 2 * np.pi * np.cumsum(f * (1 + (c - .5) * .004)) / SR; y[:, c] = np.sin(ph + 2.2 * (1 - u) * np.sin(ph * r)) + .7 * np.sin(ph * r + 1.6 * np.sin(ph * .5)); y[:, c] *= 1 - .45 * (.5 + .5 * np.sin(2 * np.pi * (55 - 25 * u) * t))
        return y * (np.clip(t / .006, 0, 1) * (1 - u) ** 1.7)[:, None] * .28 * v
P._i.update(
    cris=Cristal(), crisL=Cristal(2.2, .35), crisC=Cristal(.28, .7), crisF=Cristal(1.5, .8, 1), poud=Poudre(), poudB=Poudre(38, -1), poudG=Poudre(90, 1, 1), balH=Balai(350, 6500, .92), balB=Balai(5200, 260, .12), balM=Balai(700, 2600, .5), balC=Balai(1800, 7000, .55), balG=Balai(160, 1500, .9), nap=Nappe(), napD=Nappe(900, .4, 1.6), napV=Nappe(2600, .03, .7), ray=Rayon(), rayD=Rayon(3200, .8), tors=Torsion(), torsG=Torsion(-12, 1.06), torsM=Torsion(5, 1.5),
    # explosions, tonnerre
    boum1=V(394127, .15, 2.6, -2, 1.6), boum2=V(434431, .28, 1.8, -3, 1.5), boum3=V(268554, .04, 3, -5, 1.4), boum4=V(251759, .07, 1.4, -4, 1.6), boum5=V(380444, 0, 2.2, -3, 1.5), tonn=V(394959, .56, 4.5, -4, 1.5), tonn2=V(237409, .17, 3.5, -5, 1.4), roule=V(432106, .2, 5, -3, 1.5),
    # métal, pierre, bois
    fermet=V(209772, .25, 1.6, -5, 1.4), portail=V(406197, .31, 2.2, -5, 1.4), portail2=V(369924, .05, 2.1, -7, 1.3), clos=V(153362, .11, .4, -4, 1.4), porte=V(164566, .1, .9, -5, 1.5), loquet=V(335754, .05, .35, -4), encl=V(386111, 0, 2.6, -12), enclC=V(386114, 0, .7, -8), martel=V(319529, .02, 1.4, -8, 1.3), tuyau=V(369119, .09, 1.6, -7, 1.4),
    epee=V(326802, 0, 1.2, -8), racle=V(340512, .12, .8, -12, 1.4), chaine=V(104003, .23, 1.2, -7, 1.3), chaineP=V(340534, .12, .3, -5), dalle=V(321143, .01, 2, -9, 1.4), eclats=V(204110, 2.5, 1.2, -9), bois=V(349264, .42, .6, -7, 1.3), verre=V(389804, .3, .65, -9), glace=V(422633, .27, .7, -7), poing=V(348244, .04, .7, -4, 1.6),
    # feu, air, lames
    feu=V(244926, .18, 3.4, -4, 1.3), feu2=V(412558, .4, 1.6, -4, 1.3), brule=V(381855, .1, 2.3, -5), torche=V(249809, 2.1, .9, -5, 1.2), lame=V(395264, .02, .35, -7), lame2=V(395265, .02, .3, -5), fend=V(60004, .04, .28, -5), souf=V(427823, .14, .5, -7), souf2=V(398608, 1.58, .7, -5), souf3=V(60028, .55, .8, -5), fouet=V(254871, 1.02, .7, -5), souffleM=V(421094, .82, .5, -3), vent=V(410369, .1, 3.5, -7), aspi=V(394127, .15, 2.2, 0, 1.4, env=True), aspiM=V(209772, .25, 1.2, -3, 1.3, env=True), aspiF=V(412558, .4, 1.3, -2, 1.3, env=True), aspiV=V(389804, .3, .6, -8, env=True), siffle=V(234782, .15, 1, -12), alum=V(237407, .1, 1.2, -7),
    # bêtes et présences
    rugit=V(53759, .25, 2, -7, 1.5), grogne=V(372535, 2.9, 1.2, -9, 1.6), naseau=V(275388, 2, 1.1, -9, 1.3), cri=V(10345, .65, 1.6, -19, 1.5), gond=V(104096, .07, 1.3, -17, 1.4), glas=V(76405, .02, 4.2, -7), glas2=V(402382, 7.15, 5, -5),
    # cartes, papier, cuir
    pap=V(406400, .08, .5, -4), pap2=V(343098, .24, .45, -5), tire=V(317396, .18, .45, -4), melange=V(256508, 3.12, 1, -4), claque=V(217501, .43, .2, -5), glissec=V(202544, .74, .3, -4),
    # grave propre et énergie
    plonge=N.Chute(120, 32, .5, 2.2, .1), plongeP=N.Chute(100, 44, .13, 2, .25), plongeG=N.Chute(140, 27, 1.2, 3, .1), sourd=N.Gronde(300, .5), rale=N.Rale(.5, 7, -10), raleM=N.Rale(1.5, 4, 8))
def T(e):
    p = e.M.piste
    for n, l, r, hp, lp in (('grave', -22, .06, 32, 500), ('corps', -19.5, .2, 60, 9000), ('clac', -21, .12, 150, None), ('air', -23.5, .3, 180, None), ('cris', -22, .42, 350, None), ('halo', -23.5, .5, 90, 7000), ('nrj', -23.5, .3, 80, 7500), ('bete', -24, .35, 70, 5000), ('loin', -26, .65, 80, 6000)): p(n, 0, l, r, hp, lp)
def L(*l): return lambda e, i=0: [e.j(q[0], q[1], (i + q[2][0]) if isinstance(q[2], tuple) else q[2], q[4] if len(q) > 4 else 38, q[5] if len(q) > 5 else 0, q[3]) for q in l]
A = lambda t=0: (t,)  # instant compté depuis l'impact
def gerbe(e, t, notes, pas, v=.8, inst='cris', piste='cris', monte=.25): [e.j(piste, inst, t + k * pas, m, 0, v * (1 - monte + monte * k / max(1, len(notes) - 1))) for k, m in enumerate(notes)]
def halo(e, t, notes, d, v=.8, inst='nap'): [e.j('halo', inst, t, m, d, v) for m in notes]
def choc(e, t, v=1, corps='boum4', clac='poing'): e.j('grave', 'plonge', t, v=v); e.j('corps', corps, t, v=v); e.j('clac', clac, t, v=v * .7)

# ---------- MAGIE : la carte s'ouvre comme un livre de lumière. Tout monte, tout est pur. Éclosion à 1,00 s = éclat du cercle dans la scène « activer »
def magie(e, i=0):
    e.j('air', 'pap2', 0, d=.2, v=.6); gerbe(e, .06, (62, 69, 74, 77, 81, 84, 88), .125, .85); e.j('air', 'balH', .1, d=.9, v=.8); e.j('cris', 'poud', .35, d=.65, v=.5); halo(e, .15, (50, 57), .8, .5, 'napD')
    halo(e, 1, (50, 57, 65, 69, 76), .9, .9, 'napV'); e.j('cris', 'crisL', 1, 86, v=.9); e.j('cris', 'crisL', 1.02, 93, v=.6); e.j('cris', 'poudB', 1.03, d=1.4, v=.7); e.j('grave', 'plonge', 1, v=.8); e.j('air', 'souf3', .98, v=.7); e.j('corps', 'boum2', 1, v=.35)
# ---------- PIÈGE : le mécanisme claque, la mâchoire se tend, puis se referme. Tout descend, tout est faux exprès (triton). Fermeture à 1,00 s
def piege(e, i=0):
    e.j('clac', 'loquet', .02, v=.9); e.j('clac', 'chaineP', .09, v=.9); e.j('corps', 'clos', .09, v=.7); e.j('nrj', 'tors', .12, 74, 1.1, .8); e.j('clac', 'racle', .3, d=.62, v=.45); [e.j('clac', 'crisC', .3 + .085 * k, 81 - k * 3, v=.35 + .04 * k) for k in range(8)]; e.j('air', 'aspiV', .47, v=.6)
    e.j('grave', 'plonge', 1, v=1); e.j('corps', 'fermet', 1, v=1); e.j('clac', 'chaine', 1, v=.9); e.j('nrj', 'torsG', 1, 62, 1.3, .9); e.j('cris', 'crisF', 1.01, 62, v=.6); e.j('cris', 'crisF', 1.01, 68, v=.6); e.j('bete', 'cri', 1.1, d=1.1, v=.45); e.j('loin', 'portail', 1.02, v=.6)
# ---------- EFFET DE MONSTRE : quelque chose de vivant prend son souffle et pousse une onde
def monstre(e, i=0):
    e.j('bete', 'grogne', 0, d=.8, v=.8); e.j('air', 'balG', 0, d=.2, v=.7); e.j('nrj', 'torsM', .1, 45, .8, .8); choc(e, .11, .75, 'tuyau'); halo(e, .11, (38, 50, 57), .5, .7, 'napV'); e.j('cris', 'cris', .13, 69, v=.5); e.j('cris', 'cris', .26, 74, v=.55); e.j('air', 'balM', .15, d=.7, v=.6)
# ---------- invocations
def i_normale(e, i): e.j('air', 'balC', 0, d=.16, v=.7); choc(e, i, .9, 'porte'); e.j('clac', 'claque', i, v=.7); e.j('cris', 'crisC', i + .005, 74, v=.5); halo(e, i, (50, 57), .15, .5, 'napV'); e.j('air', 'balB', i, d=.55, v=.5)
def i_speciale(e, i):  # un sceau s'ouvre : montée brève, éclat, traîne de lumière
    e.j('air', 'balH', 0, d=i, v=.8); gerbe(e, .02, (69, 74, 81), i / 3.4, .6, 'crisC'); choc(e, i, .85, 'boum2'); e.j('nrj', 'ray', i, 50, v=.8); e.j('cris', 'crisL', i, 81, v=.7); e.j('cris', 'crisL', i + .02, 86, v=.5); e.j('cris', 'poudB', i + .04, d=1.1, v=.6); e.j('air', 'balB', i, d=.9, v=.5)
def i_tombe(e, i):  # revient d'entre les morts : la pierre glisse, un souffle froid, une cloche voilée
    e.j('clac', 'racle', 0, v=.4); e.j('bete', 'gond', 0, v=.5); e.j('corps', 'dalle', i, v=.9); e.j('grave', 'plonge', i, v=.8); e.j('bete', 'naseau', i + .1, v=.8); e.j('nrj', 'torsM', i + .05, 50, 1.6, .5); halo(e, i, (50, 53, 57), 1.2, .7, 'napD'); e.j('loin', 'glas', i, v=.8); e.j('cris', 'poud', i + .3, d=1.6, v=.4)
def i_grand(e, i):  # une présence énorme se pose
    e.j('air', 'aspi', i - 1.55, v=.7); e.j('air', 'balG', 0, d=i, v=.8); choc(e, i, 1, 'boum1'); e.j('corps', 'dalle', i + .02, v=.6); e.j('nrj', 'rayD', i, 38, v=.9); halo(e, i, (38, 45, 50, 57), 1.3, .8, 'napV'); e.j('bete', 'rugit', i + .3, v=.8); e.j('grave', 'plonge', i + .45, v=.6); e.j('corps', 'boum2', i + .45, v=.4); e.j('loin', 'tonn2', i + .6, v=.6)
def i_fusion(e, i):  # deux mélodies tournent l'une autour de l'autre, se rapprochent, et deviennent une seule note
    n = 9; T_ = [i * (1 - (1 - k / n) ** 1.5) for k in range(n)]
    for k, t in enumerate(T_): e.j('cris', 'crisC', t, 86 - k * 1.5 // 1, v=.45 + .05 * k); e.j('nrj', 'crisF', t + .02, 50 + k * 1.5 // 1, v=.45 + .05 * k)
    e.j('air', 'souf3', .02, v=.6); e.j('air', 'souf2', .4, v=.7); e.j('air', 'aspi', i - 1.9, v=.7); e.j('nrj', 'torsM', 0, 45, i, .6)
    choc(e, i, 1, 'boum3'); e.j('nrj', 'ray', i, 50, v=1); halo(e, i, (50, 57, 62, 69), 1.4, .9, 'napV'); e.j('cris', 'crisL', i, 74, v=.9); e.j('cris', 'poudG', i + .05, d=1.6, v=.7); e.j('air', 'feu', i, v=.5); e.j('grave', 'plonge', i + 1.05, v=.5); e.j('loin', 'glas', i + .02, v=.6)
def i_synchro(e, i):  # quatre anneaux s'accordent (quatre notes justes), puis la lumière les traverse
    for k, m in enumerate((69, 74, 76, 81)): e.j('cris', 'cris', .01 + k * i / 4, m, v=.65 + .1 * k); e.j('air', 'lame', .01 + k * i / 4, v=.4 + .1 * k); e.j('clac', 'enclC', .01 + k * i / 4, v=.3)
    e.j('air', 'balH', .1, d=i - .1, v=.8); choc(e, i, .85, 'boum4'); e.j('nrj', 'ray', i, 62, v=1); e.j('nrj', 'ray', i, 50, v=.7); halo(e, i, (50, 57, 64, 69, 74), 1.5, .9, 'napV'); e.j('cris', 'crisL', i, 86, v=.9); e.j('cris', 'crisL', i + .03, 93, v=.6); e.j('cris', 'poudB', i + .05, d=1.8, v=.6)
def i_xyz(e, i):  # deux étoiles en orbite de plus en plus vite, un trou de silence, puis le gouffre
    t, p, k = 0, .19, 0
    while t < i * .84: e.j('cris', 'crisC', t, (81, 74)[k % 2] + k // 3, v=.35 + .5 * t / i); t += p; p = max(.028, p * .86); k += 1
    e.j('nrj', 'torsG', 0, 69, i * .86, .7); e.j('air', 'balG', 0, d=i * .86, v=.9); choc(e, i, 1, 'boum5'); e.j('corps', 'boum3', i + .02, v=.6); e.j('nrj', 'rayD', i, 38, v=.9); e.j('nrj', 'torsG', i, 50, 2.4, .6); halo(e, i, (38, 45, 53, 62), 1.8, .8, 'napV'); e.j('cris', 'poudG', i + .1, d=2.4, v=.6); e.j('cris', 'crisL', i + .5, 81, v=.45); e.j('cris', 'crisL', i + .85, 74, v=.45); e.j('loin', 'tonn', i + .2, v=.6)
def i_lien(e, i):  # huit flèches se verrouillent une à une, le portail s'allume
    for k in range(8): t = .01 + i * k / 8; e.j('clac', 'loquet', t, d=.12, v=.5 + .05 * k); e.j('cris', 'crisC', t, (62, 65, 69, 72, 74, 77, 81, 84)[k], v=.4 + .06 * k)
    e.j('air', 'balH', .1, d=i - .1, v=.6); choc(e, i, .9, 'portail'); e.j('nrj', 'ray', i, 50, v=1); e.j('nrj', 'ray', i + .09, 57, v=.6); halo(e, i, (50, 57, 65), 1.1, .8, 'napV'); e.j('clac', 'chaine', i + .02, v=.5); e.j('cris', 'crisL', i, 86, v=.7); e.j('air', 'balB', i, d=1.2, v=.5)
def i_rituel(e, i):  # une flamme, un murmure d'hommes, une cloche : la cérémonie s'accomplit
    e.j('air', 'alum', 0, v=.7); [e.acc('halo', 'hommesS', .02 + k * i / 2, (50, 57), .2, .5 + .15 * k) for k in range(2)]; e.j('air', 'aspiF', max(0, i - .98), v=.6); choc(e, i, .85, 'boum2'); e.j('air', 'feu', i, v=.9); e.j('cris', 'glas2', i, v=1); e.acc('halo', 'hommesA', i, (50, 53, 57, 62), 1.7, .9); e.j('nrj', 'rayD', i, 50, v=.6); e.j('cris', 'poud', i + .4, d=2.2, v=.5); e.j('loin', 'glas', i + 1.9, v=.6)
def f_debut(e, i):  # les portes de l'arène
    e.j('bete', 'gond', 0, v=.6); e.j('air', 'aspi', i - 1.95, v=.7); e.j('air', 'balG', .2, d=i - .2, v=.8); choc(e, i, 1, 'portail2'); e.j('corps', 'boum1', i, v=.6); halo(e, i, (38, 45, 50, 57), 1.2, .9, 'napV'); e.j('nrj', 'rayD', i, 38, v=.8); e.j('grave', 'plonge', i + 1.5, v=.8); e.j('corps', 'boum3', i + 1.5, v=.6); halo(e, i + 1.5, (34, 46, 53, 62, 65), 1.6, .9, 'napV'); e.j('cris', 'glas2', i + 1.5, v=.9); e.j('cris', 'poudB', i + 1.55, d=1.8, v=.5); e.j('loin', 'tonn', i + .1, v=.6)
def f_victoire(e, i):  # la lumière gagne : trois accords qui s'ouvrent, le dernier en majeur
    gerbe(e, .02, (62, 69, 74, 77), i / 4.4, .6, 'crisC'); e.j('air', 'balH', 0, d=i, v=.7)
    for t, H, m in ((0, (38, 50, 57, 65), 77), (.85, (34, 46, 58, 65), 82), (1.7, (38, 50, 57, 62, 66), 86)): choc(e, i + t, .8 + t / 9, 'boum2' if t < 1.7 else 'boum1'); halo(e, i + t, H, .75 if t < 1.7 else 2.2, .9, 'napV'); e.j('nrj', 'ray', i + t, H[1], v=.8); e.j('cris', 'crisL', i + t, m, v=.9)
    e.j('cris', 'poudG', i + 1.75, d=2.4, v=.8); e.j('cris', 'glas2', i + 1.7, v=.6)
def f_defaite(e, i):  # la lumière se retire
    e.j('nrj', 'torsG', .1, 69, i - .1, .5); gerbe(e, .1, (81, 77, 74, 69), .32, .6, monte=-.3); e.j('grave', 'plonge', i, v=.9); e.j('corps', 'portail2', i, v=.9); e.j('cris', 'glas2', i, v=.9); halo(e, i, (38, 45, 53), 1.6, .8, 'napD'); halo(e, i + 1.6, (33, 45, 52), 1.6, .7, 'napD'); e.j('air', 'vent', i + .2, v=.6); e.j('loin', 'glas', i + 2, v=.7)
def f_nul(e, i): e.j('cris', 'glas2', .03, v=.7); e.j('clac', 'encl', .03, v=.6); choc(e, i, .8, 'boum2'); e.j('clac', 'encl', i, v=.8); halo(e, i, (45, 52, 57), 1.6, .8, 'napV'); e.j('cris', 'crisL', i, 81, v=.6); e.j('cris', 'crisL', i + .1, 76, v=.6)
# ---------- combat : suit la scène « attaque » (charge 0-0,8 s, élan 0,85 s, choc 1,28 s)
def c_declare(e, i=0): e.j('clac', 'epee', .005, v=.7); e.j('corps', 'tuyau', .01, v=.8); e.j('grave', 'plonge', .01, v=.8); e.j('nrj', 'torsM', .05, 38, .9, .8); e.j('air', 'balG', .1, d=.85, v=.7); halo(e, .01, (38, 45), .5, .6, 'napV')
def c_elan(e, i=0): e.j('air', 'balH', 0, d=.43, v=1); e.j('air', 'torche', 0, v=.7); e.j('air', 'fouet', .2, v=.6); e.j('nrj', 'torsM', 0, 50, .5, .5)
def c_choc(e, i=0): choc(e, .015, 1, 'boum4'); e.j('clac', 'epee', .015, v=.9); e.j('clac', 'glace', .02, v=.6); e.j('corps', 'martel', .015, v=.6); e.j('nrj', 'ray', .015, 50, v=.7); e.j('air', 'balB', .02, d=.9, v=.7); e.j('loin', 'encl', .02, v=.5)
def c_direct(e, i=0): choc(e, .02, 1, 'boum1'); e.j('corps', 'boum4', .02, v=.9); e.j('corps', 'dalle', .04, v=.5); e.j('nrj', 'rayD', .02, 38, v=.9); e.j('nrj', 'torsG', .05, 57, 1.4, .6); e.j('air', 'balB', .02, d=1.4, v=.7); e.j('grave', 'plonge', .26, v=.5); e.j('loin', 'tonn2', .25, v=.6)
def c_grosdeg(e, i=0): choc(e, .01, 1, 'boum4'); e.j('corps', 'dalle', .02, v=.5); e.j('nrj', 'torsG', .02, 62, 1.6, .8); e.j('cris', 'crisF', .03, 68, v=.5); e.j('air', 'balB', .02, d=1.2, v=.6); e.j('grave', 'plonge', .24, v=.6); e.j('corps', 'boum3', .24, v=.4)
# ---------- destructions
def d_carte(e, i=0): e.j('clac', 'glace', .005, v=1); e.j('clac', 'verre', .01, v=.7); e.j('corps', 'dalle', .005, d=.9, v=.7); e.j('grave', 'plonge', .005, v=.8); e.j('cris', 'poudB', .05, d=.8, v=.7); e.j('air', 'balB', .01, d=.7, v=.5)
def d_combat(e, i=0): d_carte(e); e.j('corps', 'boum4', .005, v=.9); e.j('clac', 'epee', .005, v=.4); e.j('air', 'feu2', .02, v=.4)
def d_epique(e, i=0): e.j('bete', 'rugit', .05, d=.95, v=.7); e.j('air', 'aspi', -.68, v=.8); e.j('nrj', 'torsM', .1, 45, .92, .8); choc(e, 1.02, 1, 'boum1'); e.j('corps', 'boum3', 1.3, v=.6); e.j('clac', 'verre', 1.03, v=.9); e.j('clac', 'glace', 1.05, v=.8); e.j('corps', 'dalle', 1.04, v=.8); e.j('nrj', 'rayD', 1.02, 38, v=.9); e.j('cris', 'poudB', 1.1, d=2, v=.8); e.j('air', 'feu', 1.05, v=.6); e.j('loin', 'tonn', 1.15, v=.8)
def d_masse(e, i=0): e.j('air', 'aspi', -.7, v=.9); e.j('air', 'balG', 0, d=1.2, v=.9); [(choc(e, 1.2 + t, v, b), e.j('clac', c, 1.21 + t, v=.8 * v), e.j('corps', 'dalle', 1.22 + t, v=.6 * v)) for b, c, t, v in (('boum1', 'verre', 0, 1), ('boum2', 'glace', .28, .8), ('boum3', 'verre', .62, .9))]; e.j('nrj', 'rayD', 1.2, 38, v=.8); e.j('cris', 'poudB', 1.4, d=2.4, v=.8); e.j('loin', 'tonn', 1.5, v=.8)
def d_bannir(e, i=0):  # la carte est aspirée par une faille qui se referme à 1,62 s
    e.j('nrj', 'torsG', 0, 81, 1.62, .8); e.j('air', 'balG', 0, d=1.62, v=1); t, p = .1, .2
    while t < 1.55: e.j('cris', 'crisF', t, 86 - int(18 * t / 1.6), v=.2 + .35 * t / 1.6); t += p; p = max(.05, p * .88)
    e.j('grave', 'plonge', 1.62, v=.9); e.j('corps', 'clos', 1.62, v=.9); e.j('clac', 'glace', 1.63, v=.4); e.j('loin', 'encl', 1.63, v=.8); e.j('air', 'siffle', 1.66, v=.4)
SON = dict(sum_normal=i_normale, sum_special=i_speciale, monster_appear=i_tombe, sum_big=i_grand, sum_fusion=i_fusion, sum_synchro=i_synchro, sum_xyz=i_xyz, sum_link=i_lien, sum_ritual=i_rituel, duel_start=f_debut, victory=f_victoire, defeat=f_defaite, draw_game=f_nul,
    act_spell=magie, act_trap=piege, act_effect=monstre, atk_declare=c_declare, atk_launch=c_elan, atk_clash=c_choc, atk_direct=c_direct, dmg_big=c_grosdeg, card_destroy=d_carte, atk_destroy=d_combat, destroy_epic=d_epique, mass_destroy=d_masse, card_banish=d_bannir,
    card_place=L(('air', 'glissec', 0, .6), ('corps', 'porte', .085, .8, 38, .3), ('clac', 'claque', .087, .9), ('grave', 'plongeP', .087, .8), ('cris', 'crisC', .09, .35, 62)),
    card_activate=L(('air', 'balC', 0, .7, 38, .3), ('cris', 'crisC', .1, .6, 69), ('cris', 'cris', .18, .6, 74), ('halo', 'napV', .1, .6, 50, .3), ('halo', 'napV', .1, .6, 57, .3)), card_equip=L(('clac', 'epee', .005, .8), ('clac', 'loquet', .09, .8), ('cris', 'cris', .01, .6, 74), ('cris', 'cris', .1, .7, 81), ('grave', 'plongeP', .01, .6)),
    chain_link=L(('clac', 'chaineP', .005, 1), ('clac', 'chaine', .01, .6), ('corps', 'clos', .01, .7), ('cris', 'crisC', .01, .7, 69), ('cris', 'crisC', .1, .7, 76), ('grave', 'plongeP', .01, .7)), chain_resolve=L(('clac', 'loquet', 0, .7), ('cris', 'cris', .02, .6, 81), ('cris', 'cris', .07, .7, 74), ('air', 'balB', .04, .7, 38, .8), ('grave', 'plonge', .06, .6), ('halo', 'napV', .06, .6, 50, .4)),
    negate=L(('clac', 'verre', .005, 1), ('clac', 'encl', .005, .7), ('corps', 'porte', .01, .8), ('grave', 'plonge', .01, .9), ('nrj', 'torsG', .01, 1, 74, .9), ('cris', 'crisF', .01, .6, 75), ('air', 'balB', .01, .7, 38, .6)),
    atk_energy=L(('air', 'balG', 0, .9, 38, .9), ('nrj', 'torsM', 0, .9, 45, .9), ('air', 'brule', 0, .5, 38, .9), ('cris', 'poud', .1, .6, 0, .7)), atk_effect=L(('air', 'lame', 0, .8), ('cris', 'crisC', .01, .8, 81), ('cris', 'cris', .06, .7, 86), ('grave', 'plongeP', .01, .6), ('air', 'balC', 0, .6, 38, .4)), atk_negate=L(('clac', 'encl', .005, .9), ('corps', 'clos', .01, .9), ('grave', 'plonge', .01, .7), ('cris', 'crisF', .01, .8, 74), ('nrj', 'tors', .02, .6, 69, .6), ('air', 'balB', .01, .7, 38, .5)),
    dmg_small=L(('corps', 'poing', .005, 1), ('grave', 'plonge', .005, .7), ('clac', 'claque', .005, .7), ('nrj', 'tors', .01, .5, 57, .4)), battle_end=L(('corps', 'clos', .05, .7), ('grave', 'plonge', .05, .5), ('halo', 'napV', .05, .7, 45, .7), ('halo', 'napV', .05, .7, 52, .7), ('cris', 'crisL', .06, .6, 76)),
    lp_down=lambda e, i=0: [(e.j('clac', 'ferP', k * .06, v=.8 - .05 * k), e.j('cris', 'crisC', k * .06, m, v=.8 - .04 * k)) for k, m in enumerate((86, 84, 81, 77, 74, 72, 69, 65, 62))], lp_up=lambda e, i=0: (gerbe(e, 0, (69, 74, 77, 81, 86), .055, .85), e.j('cris', 'poud', .1, d=.7, v=.6), halo(e, .15, (57, 62, 69), .4, .8, 'napV')),
    card_gy=L(('air', 'balB', 0, .8, 38, .6), ('corps', 'dalle', .25, .5, 38, .6), ('grave', 'plonge', .25, .7), ('nrj', 'torsG', .1, .5, 57, .9), ('loin', 'glas', .25, .6), ('halo', 'napD', .2, .5, 45, .5)),
    card_draw=L(('air', 'tire', 0, .8), ('clac', 'claque', .1, .8), ('air', 'balC', .03, .4, 38, .2), ('cris', 'crisC', .12, .4, 81)), card_to_hand=L(('air', 'tire', 0, .7), ('air', 'balC', .04, .5, 38, .25), ('cris', 'cris', .15, .7, 74), ('cris', 'cris', .22, .6, 81), ('clac', 'claque', .15, .5)), card_select=L(('clac', 'claque', 0, .8, 38, .07), ('cris', 'crisC', 0, .3, 86)), card_move=L(('air', 'pap', 0, .8, 38, .24)),
    card_flip_up=L(('air', 'pap2', 0, .8, 38, .2), ('clac', 'claque', .1, .8), ('cris', 'crisC', .1, .6, 74), ('grave', 'plongeP', .1, .3)), card_flip_down=L(('air', 'pap', 0, .7, 38, .14), ('clac', 'claque', .125, .9)), card_remove=L(('air', 'balC', 0, .8, 38, .35), ('air', 'pap2', .05, .5), ('cris', 'poud', .05, .5, 0, .5)), card_shuffle=L(('clac', 'melange', 0, 1, 38, .68)), card_to_deck=L(('air', 'pap', 0, .6, 38, .19), ('clac', 'claque', .19, .9)),
    card_reveal=L(('air', 'pap2', 0, .6, 38, .2), ('air', 'balC', .05, .5, 38, .3), ('cris', 'crisL', .2, .9, 81), ('cris', 'crisL', .27, .6, 88), ('halo', 'napV', .2, .8, 57, .4), ('halo', 'napV', .2, .8, 65, .4), ('grave', 'plonge', .2, .5), ('cris', 'poudB', .22, .6, 0, .9)),
    ui_click=L(('clac', 'bois', 0, .7, 38, .06), ('cris', 'crisC', 0, .35, 74)), ui_click_main=L(('clac', 'loquet', 0, .6), ('cris', 'cris', .004, .6, 69), ('cris', 'cris', .05, .6, 74), ('grave', 'plongeP', 0, .5)), ui_hover=L(('cris', 'crisC', 0, .5, 86)), ui_back=L(('clac', 'bois', 0, .7, 38, .1), ('cris', 'crisC', 0, .35, 65)), ui_confirm=L(('clac', 'claque', 0, .5), ('cris', 'cris', 0, .7, 69), ('cris', 'cris', .09, .9, 76), ('halo', 'napV', .09, .6, 57, .2)), ui_error=L(('clac', 'clos', 0, .6, 38, .1), ('nrj', 'crisF', 0, .8, 57), ('nrj', 'crisF', .12, .9, 56)), ui_notify=L(('cris', 'crisL', 0, .8, 76), ('cris', 'crisL', .13, .9, 81)), ui_open=L(('air', 'balC', 0, .6, 38, .22), ('cris', 'crisC', .05, .5, 69), ('cris', 'crisC', .1, .5, 74)), ui_close=L(('air', 'balB', 0, .6, 38, .2), ('cris', 'crisC', .03, .5, 74), ('cris', 'crisC', .08, .5, 69)),
    ui_select=L(('clac', 'claque', 0, .5, 38, .06), ('cris', 'crisC', 0, .7, 77)), ui_tab=L(('clac', 'claque', 0, .6, 38, .05), ('cris', 'crisC', 0, .35, 69)), ui_scroll=L(('clac', 'ferP', 0, .5)), ui_toggle_on=L(('cris', 'crisC', 0, .6, 69), ('cris', 'crisC', .06, .8, 76)), ui_toggle_off=L(('cris', 'crisC', 0, .7, 76), ('cris', 'crisC', .06, .7, 69)))
NIVEAU = dict(act_spell=-13, act_trap=-13, act_effect=-14, negate=-13.5, dmg_big=-14, dmg_small=-19, card_destroy=-16, atk_destroy=-15, atk_declare=-17, atk_launch=-17.5, atk_energy=-14.5, card_banish=-14.5, lp_up=-15, ui_notify=-18, monster_appear=-16, sum_special=-16.5, card_remove=-19, card_reveal=-16, card_equip=-17.5, chain_link=-17)  # volume perçu voulu quand l'ancien était mal équilibré
DUREE = dict(act_spell=3.2, act_trap=3, card_banish=3)  # plus longs qu'avant : ils suivent toute la scène

# ---------- musiques : même noirceur, mais douces. Pas de grands coups ; des cordes, un chœur bouche fermée, du verre, un cœur qui bat ----------
A_, B_ = N.A_, N.B_
def tabM(M):
    N.table(M); p = M.piste
    p('halo', 0, -24, .5, 60, 2600); p('verre', -.25, -29, .6, 300, 6000); p('coeur', 0, -25, .15, 32, 900); p('bat', 0, -25.5, .3, 32, 2500); p('pouls', 0, -25, .1, 34, 700); p('sub', 0, -26, 0, None, 120); p('hommes', 0, -24, .55, 70, 2800); p('choeurH', 0, -29, .6, 200, 4000); p('violons', -.3, -25.5, .5, 170, 5000); p('altos', .15, -26, .45, 120, 4500); p('celli', .25, -23, .42, None, 4500); p('cors', -.28, -24.5, .55, None, 3200); p('pedale', 0, -27, .4, None, 900); p('ostG', .28, -28, .3, 70, 3500); p('fond', 0, -32, .6, 60, 2500); p('monte', 0, -34, .4, 80, 2500)
def tapis(M, H, m0=0, v=.6, sub=True):
    tenues(M, 'halo', 'napD', H, m0, 45, 60, v, 3); N.pedales(M, H, m0, .5)
    if sub: [M.jouer('sub', I('sub'), (m0 + i) * 4, basse(a, 26), 3.9, .6) for i, a in enumerate(H)]
def verres(M, H, m0, motif=(0, 2, 4, 3), pas=1, v=.5, dec=0):  # quelques notes de verre, comme des gouttes
    for i, a in enumerate(H):
        vs = voix(a, 69, 88)
        for k, x in enumerate(motif):
            if x is not None: M.jouer('verre', I('crisL'), (m0 + i) * 4 + dec + k * pas, vs[min(x, len(vs) - 1)], 1, v + .1 * (k == 0))
def coeur(M, n, v=.8, ts=((0, 1), (.45, .55))): [M.jouer('coeur', I('grosse'), i * 4 + t, 0, .6, v * k) for i in range(n) for t, k in ts]
def pouls(M, H, m0, ts, v=.7): [M.jouer('pouls', I('grondeL'), (m0 + i) * 4 + t, basse(a, 33), .3, v * k, jeu=.003) for i, a in enumerate(H) for t, k in ts]
def menu():
    M = Morceau(58, 16); tabM(M); J = M.jouer; H = N.HA + 'Gm Bbm Dm Dm Eb Bbm Gb A'.split(); tapis(M, H); tenues(M, 'hommes', 'choeurU', H, 0, 45, 58, .55, 3); verres(M, H, 0, (0, None, 3, 2), 1, .45); melodie(M, 'celli', 'celli', A_, 0, -12, .5); melodie(M, 'violons', 'violons', B_, 8, 0, .42); melodie(M, 'cors', 'cors', B_, 8, -12, .35); tenues(M, 'choeurH', 'choeurU', H[8:], 8, 62, 74, .4, 2); coeur(M, 16, .45, ((0, 1),))
    for b in (0, 8): J('fond', I('vent'), b * 4 + 2, 0, 0, .6); J('cloches', I('cloches'), b * 4, 62 if not b else 67, 5, .35)
    return M, -18
def arene():
    M = Morceau(80, 20); tabM(M); J = M.jouer; H = 'Dm Dm Bbm Dm'.split() + N.HA + N.HB; tapis(M, H); pouls(M, H, 0, ((0, 1), (1.5, .6), (2.5, .7))); coeur(M, 20, .7, ((0, 1), (2, .7))); verres(M, H, 0, (0, 1, 2, 4, 3, 2, 1, 2), .5, .35); rythme(M, 'bat', 'toms', 4, 16, '1.5 3.5', .35); melodie(M, 'cors', 'cors', A_, 4, -12, .5); melodie(M, 'celli', 'celli', A_, 4, -12, .4); melodie(M, 'violons', 'violons', B_, 12, 0, .5); melodie(M, 'celli', 'celli', B_, 12, -12, .5); tenues(M, 'hommes', 'choeurU', H, 0, 45, 58, .55, 3); ostinato(M, 'ostG', 'celliS', H[4:], 4, 45, [0, None, 0, 1], .5, .4); return M, -17
def duel_calme():
    M = Morceau(96, 24); tabM(M); J = M.jouer; H = N.HD_; tapis(M, H); coeur(M, 24, .6); pouls(M, H, 0, ((0, 1), (2.5, .5))); verres(M, H, 0, (0, None, 2, None, 4, None, 3, None), .5, .4); melodie(M, 'celli', 'celli', A_, 8, -12, .5); melodie(M, 'altos', 'altos', B_, 16, 0, .4); tenues(M, 'hommes', 'choeurU', H, 0, 45, 57, .5, 3)
    for b in (0, 12): J('fond', I('vent'), b * 4 + 4, 0, 0, .6)
    return M, -17
def duel_combat():
    M = Morceau(96, 24); tabM(M); J = M.jouer; H = N.HD_; tapis(M, H, v=.7); pouls(M, H, 0, ((0, 1), (.75, .5), (1.5, .8), (2.5, .5), (3, .8))); coeur(M, 24, .85, ((0, 1), (1.5, .6), (3, .75))); ostinato(M, 'ostG', 'celliS', H, 0, 45, [0, 0, 1, 0, 0, 0, 2, 1], .5, .5); rythme(M, 'bat', 'toms', 8, 16, '.75 2.25 3.5', .45); verres(M, H, 0, (0, 2, 4, 2), 1, .45, .5)
    melodie(M, 'cors', 'cors', A_, 8, -12, .65); melodie(M, 'celli', 'celli', A_, 8, -12, .55); melodie(M, 'violons', 'violons', B_, 16, 0, .62); melodie(M, 'cors', 'cors', B_, 16, -12, .6); tenues(M, 'hommes', 'hommes', H, 0, 45, 59, .6, 3); tenues(M, 'choeurH', 'choeurU', N.HB, 16, 62, 76, .5, 3); tenues(M, 'altos', 'altos', N.HA + N.HB, 8, 53, 67, .45, 3); J('metal', I('vagueL'), 32 - 6.6, 0, 1, .3); return M, -15.5
def duel_danger():
    M = Morceau(96, 24); tabM(M); J = M.jouer; H = N.HD_; tapis(M, H, v=.75); coeur(M, 24, .95, ((0, 1), (.45, .6), (2, .9), (2.45, .55))); pouls(M, H, 0, [(k * .5, 1 if k % 4 == 0 else .55) for k in range(8)]); ostinato(M, 'ostG', 'celliS', H, 0, 45, [0, 0, 1, 0, 2, 0, 1, 0], .5, .6); rythme(M, 'bat', 'toms', 0, 24, '.75 1.75 3.25 3.5', .45); tenues(M, 'trem', 'violonsT', H, 0, 70, 82, .4, 2); M.piste('trem', -.1, -31, .5, 250, 4500)
    tenues(M, 'trem', 'violonsT', H, 0, 70, 82, .4, 2); melodie(M, 'cors', 'cors', A_, 8, -12, .75); melodie(M, 'celli', 'celli', A_, 8, -12, .65); melodie(M, 'violons', 'violons', B_, 16, 0, .7); melodie(M, 'cors', 'cors', B_, 16, -12, .7); tenues(M, 'hommes', 'hommes', H, 0, 43, 58, .7, 3); tenues(M, 'choeurH', 'choeurU', N.HA + N.HB, 8, 62, 77, .55, 3); verres(M, H, 0, (4, 3, 2, 3), 1, .45, .5)
    for b in range(0, 24, 4): J('cloches', I('cloches'), b * 4, {'Dm': 62, 'Gm': 62, 'Eb': 67, 'A': 64}.get(H[b], 65), 4, .4)
    return M, -15
MUS = dict(menu=menu, arene=arene, duel_calme=duel_calme, duel_combat=duel_combat, duel_danger=duel_danger)
def fais(n, d):
    O.R = np.random.default_rng(1996)
    if n in MUS:
        M, l = MUS[n](); y = N.sombre(M.mixer(l), l, poids=1, harm=1, aigu=-7); P.mp3(y, f'{d}/{n}.mp3', 144); q = [round(O.sonie(y[int(k * len(y) / 8):int((k + 1) * len(y) / 8)]), 1) for k in range(8)]
        return f'{n}: {M.N / SR:.2f} s, {O.sonie(y):.1f} LUFS, téléphone {N.petit(y):.1f}, bandes% {N.bandes(y)}, intensité {q}'
    ev = n in EV.EVENEMENTS; e = EV.Ev(); _, i, duree, _ = EV.EVENEMENTS[n] if ev else (0, 0, BR.B[n][0], 0); duree = DUREE.get(n, duree); PRE = EV.PRE; EV.PRE = 2; e.M = Morceau(60, 3 if duree >= 3 else 2); T(e)
    try: SON[n](e, i)
    finally: EV.PRE = PRE
    y = N.sombre(e.M.mixer(-16, 6, False), -16, 8, -3, 1.6, -1); a = int((2 + (.025 if ev else .023 if n in ('card_place', 'card_gy') else -.003)) * SR); y = y[a:a + int(duree * SR)].copy(); k = 88; y[:k] *= np.linspace(0, 1, k)[:, None]; k = int(min(1.4, duree * .45) * SR); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
    vieux = NIVEAU.get(n) or N.petit(O.sf.read(f'{N.ANCIEN}/sceau/{n}.mp3', always_2d=True)[0]); y *= db(vieux - .5 - N.petit(y)); c = np.abs(y).max()
    if c > .87: y = O.limiteur(np.concatenate([y, np.zeros((400, 2))]), .85)[:len(y)]
    N.ecrit(y, f'{d}/{n}.mp3'); w = N.rm(y); m = ''
    if ev: t = np.arange(max(0, i - .3), i + .3, .005); m = f' impact {i} mesuré {t[np.argmax([w[int((u + .03) * SR)] - w[int(max(0, u - .02) * SR)] for u in t])] + .025:.2f}'
    return f'{n}: crête {np.abs(y).max():.2f} (avant {c:.1f}), téléphone {N.petit(y):.1f} (ancien {vieux:.1f}), bandes% {N.bandes(y)}{m}'
if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True); assert set(SON) == set(BR.B) | set(EV.EVENEMENTS), set(SON) ^ (set(BR.B) | set(EV.EVENEMENTS))
    for n in sys.argv[2:] or [*SON, *MUS]: print(fais(n, d), flush=True)

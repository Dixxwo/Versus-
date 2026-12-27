# Sons d'événements du « Sceau des Pharaons » : invocations, début et fin de duel, joués par le même orchestre.
# Chaque invocation frappe à l'instant attendu par l'animation (IMPACT dans js/sim/anim.js). Usage : python evenements.py <sortie> [nom…]
import sys, os, numpy as np, lameenc
import orchestre as O
from orchestre import SR
from partitions import I, table, risha, Morceau
PRE = .5  # marge avant le début, coupée ensuite
class Ev:
    def __init__(s): s.M = Morceau(60, 3); table(s.M)
    def j(s, p, i, t, m=0, d=1, v=.8): s.M.jouer(p, I(i), PRE + t, m, d, v, jeu=.002)
    def acc(s, p, i, t, notes, d, v=.85): [s.j(p, i, t, m, d, v) for m in notes]
    def suite(s, p, i, t, notes, pas, d=.3, v=.7, enfle=.3): [s.j(p, i, t + k * pas, m, d, v + enfle * (k / max(1, len(notes) - 1) - 1) ) for k, m in enumerate(notes)]
    def frappe(s, t, v=.95, crash=True, gong=True):
        s.j('taiko', 'taiko', t, v=v); s.j('timb', 'timb', t, 38, 2, v); s.j('sub', 'sub', t, 38, .9, .9)
        if crash: s.j('metal', 'crash', t, v=v * .9)
        if gong: s.j('gong', 'gong', t, v=v * .8)
def normale(e, i):
    e.j('taiko', 'taiko', i, v=.7); e.j('cadre', 'cadreG', i, v=.9); e.acc('oud', 'oud', i, (50, 62, 69), .8, .8); e.acc('cuivresS', 'corsS', i, (50, 57), .3, .7); e.j('sag', 'sagates', i + .02, v=.5)
def speciale(e, i):
    e.suite('harpe', 'cithare', .02, (62, 63, 66, 69, 70, 74), i / 6, .4, .8); e.frappe(i, .65, False, False); e.acc('chant', 'choeurStac', i, (62, 69, 74), .45, .7); e.acc('cuivresS', 'corsS', i, (50, 57, 62), .4, .8); e.j('sag', 'sagates', i, v=.6)
def outretombe(e, i):
    e.acc('celli', 'celliT', .02, (50, 51), 1.1, .7); e.j('gong', 'gongD', .02, v=.8); e.acc('chant', 'choeurStac', i, (38, 45, 51), .5, .8); e.acc('chant', 'choeurStac', i + .55, (38, 45, 50), .8, .6); e.frappe(i, .7, False, False); e.j('cloches', 'cloches', i, 62, 2, .5)
def puissante(e, i):
    e.j('metal', 'vague', i - 1.53, v=.8); [e.j('timb', 'timb', k * i / 8, 45, .3, .3 + .07 * k) for k in range(8)]; e.suite('ostG', 'celliS', 0, (50, 51, 54, 57, 58, 57, 60, 61), i / 8, .1, .9)
    e.frappe(i, 1); e.acc('trombones', 'trombones', i, (38, 50, 57), 1.5, .95); e.acc('cors', 'cors', i, (62, 66), 1.5, .95); e.acc('choeurH', 'choeurStac', i, (62, 66, 69, 74), 1.5, .85)
    e.acc('trompettes', 'trompettesS', i, (69, 74), .4, .9); e.suite('cors', 'cors', i + .55, (69, 70, 69), .28, .3, .9, 0)
def fusion(e, i):  # deux lignes qui tournent l'une vers l'autre, puis ne font qu'une
    p = i / 12; e.suite('ostV', 'violonsS', 0, (86, 84, 82, 81, 82, 81, 79, 78, 79, 78, 75, 74), p, .09, .9); e.suite('ostG', 'celliS', 0, (50, 51, 54, 55, 54, 55, 57, 58, 57, 58, 60, 62), p, .09, .9); e.suite('harpe', 'harpe', 0, (62, 66, 69, 74, 78, 81), i / 6, .8, .7); e.j('metal', 'vague', i - 1.53, v=.8)
    e.frappe(i, 1); e.acc('trombones', 'trombones', i, (50, 57, 62), 1.1, .9); e.acc('choeurH', 'choeurStac', i, (62, 66, 69, 74), .95, .9); e.acc('cors', 'cors', i, (62, 66, 69), .95, .9)
    e.acc('choeurH', 'choeurStac', i + 1, (63, 67, 70, 75), .5, .7); e.acc('cors', 'cors', i + 1, (63, 67, 70), .5, .8); e.acc('choeurH', 'choeurStac', i + 1.5, (62, 66, 69, 74), 1.1, .75); e.acc('cors', 'cors', i + 1.5, (62, 66, 69), 1.1, .8); e.j('timb', 'timb', i + 1.5, 38, 1, .7)
def synchro(e, i):  # une lumière qui monte
    e.suite('harpe', 'harpe', 0, (62, 66, 69, 74, 78, 81, 86, 90), i / 8, 1, .85); e.suite('ostV', 'violonsS', 0, (74, 78, 81, 86, 90, 93), i / 6, .1, .8); e.j('verres', 'verres', 0, 81, 1.5, .8); e.j('metal', 'carillon', i - .1, v=.8)
    e.frappe(i, .8, True, False); e.acc('choeurH', 'choeurStac', i, (69, 74, 78, 81), 1.7, .85); e.acc('trompettes', 'trompettes', i, (69, 74), .35, .9); e.acc('trompettes', 'trompettes', i + .4, (74, 78), 1.2, .9); e.acc('cors', 'cors', i, (57, 62, 66), 1.6, .8); e.acc('violons', 'violons', i, (81, 86), 1.7, .8); e.j('cloches', 'cloches', i, 74, 3, .7)
def xyz(e, i):  # un tourbillon qui s'effondre, puis le vide répond
    e.suite('harpe', 'cithare', 0, (86, 82, 81, 78, 75, 74, 70, 69, 66, 63, 62, 58), i / 12, .5, .9); e.acc('violons2', 'violonsT', 0, (74, 75), i, .8); e.j('metal', 'vague', i - 1.53, v=.9); e.acc('chant', 'choeurStac', .05, (45, 51), i - .15, .6)
    e.frappe(i, 1); e.j('gong', 'gongD', i, v=.9); e.acc('chant', 'choeurStac', i, (50, 57, 63, 66), 1.1, .95); e.acc('trombones', 'trombones', i, (38, 45, 51), 1.1, .95); e.acc('chant', 'choeurStac', i + 1.15, (50, 57, 62, 69), 1.5, .8); e.acc('trombones', 'trombones', i + 1.15, (38, 45, 50), 1.5, .8); e.j('cloches', 'cloches', i + 1.15, 62, 3, .6)
def lien(e, i):  # trois maillons se verrouillent
    for k, m in enumerate((50, 57, 62)):
        t = i * k / 3 + .02; e.j('metal', 'enclume', t, v=.55 + .1 * k); e.acc('cuivresS', 'trombonesS', t, (m, m + 7), .15, .8); e.suite('ostA', 'altosS', t, (m + 12, m + 19), i / 6, .1, .8)
    e.j('metal', 'enclume', i, v=.9); e.frappe(i, .9, True, False); e.acc('trompettes', 'trompettes', i, (69, 74), 1.1, .9); e.acc('cors', 'cors', i, (50, 57, 62), 1.2, .9); e.acc('chant', 'choeurStac', i, (62, 69, 74), 1.1, .7)
def rituel(e, i):  # une incantation
    for k, dm in enumerate((0, 0, 1)): e.acc('chant', 'choeurStac', .03 + k * i / 3, (38 + dm, 50 + dm, 57 + dm), .15, .6 + .1 * k); e.j('darb', 'doum' if k != 1 else 'tek', .03 + k * i / 3, v=.8)
    e.frappe(i, .9, False); e.j('cloches', 'cloches', i, 62, 4, .8)
    for t, ds, d in ((0, (50, 57, 62), .45), (.5, (51, 58, 63), .2), (.75, (54, 57, 66), .4), (1.2, (51, 58, 63), .2), (1.45, (50, 57, 62), 1.6)): e.acc('chant', 'choeurStac', i + t, ds, d, .85); e.j('taiko', 'taiko', i + t, v=.6)
    risha(e.M, PRE + i + 1.45, 62, 1, .6); e.acc('trombones', 'trombones', i + 1.45, (38, 45), 1.5, .8)
def debut(e, i):  # l'appel du Sceau
    e.j('metal', 'vague', 0, v=.9); [e.j('timb', 'timb', .3 + k * (i - .3) / 10, 45, .3, .25 + .07 * k) for k in range(10)]; e.acc('chant', 'choeurStac', .1, (50, 57), i - .25, .5); e.suite('ostG', 'celliS', i - .75, (50, 51, 54, 57, 58, 60), .125, .1, .9)
    e.frappe(i, 1)
    for t, m, d in ((0, 62, .5), (.55, 69, .2), (.75, 70, .4), (1.15, 69, 1.4)): e.acc('cors', 'cors', i + t, (m, m - 12), d, .95); e.j('trompettes', 'trompettes', i + t, m, d, .85); e.j('choeurH', 'choeurStac', i + t, m, d, .8)
    e.acc('trombones', 'trombones', i, (50, 57), 1.1, .9); e.frappe(i + 1.15, .85, True, False); e.acc('trombones', 'trombones', i + 1.15, (38, 50, 54), 1.4, .9)
def victoire(e, i):
    for t, m, d in ((.05, 62, .2), (.28, 69, .2), (.5, 70, .22)): e.acc('cors', 'cors', t, (m, m - 12), d, .85); e.j('trompettes', 'trompettes', t, m, d, .8)
    e.frappe(i, 1, True, False); e.acc('trompettes', 'trompettes', i, (69, 74), .55, .95); e.acc('trompettes', 'trompettes', i + .6, (74, 78), 1.9, .95); e.acc('cors', 'cors', i, (57, 62, 66), 2.5, .9); e.acc('trombones', 'trombones', i, (38, 50, 57), 2.5, .85); e.acc('choeurH', 'choeurStac', i, (62, 66, 69, 74), 2.5, .85); e.acc('violons', 'violons', i, (78, 81, 86), 2.5, .85)
    e.suite('harpe', 'harpe', i + .6, (62, 66, 69, 74, 78, 81, 86), .08, 1.2, .8); e.j('cloches', 'cloches', i + .6, 74, 3, .7); e.j('timb', 'timb', i + .6, 38, 2, .8); e.j('metal', 'carillon', i + .6, v=.6)
def defaite(e, i):
    e.acc('celli', 'celliT', 0, (50, 51), i, .7); e.suite('cors', 'cors', .1, (74, 72, 70), .45, .45, .7, 0)
    e.frappe(i, .85, False); e.j('gong', 'gongD', i, v=.9); e.j('cloches', 'cloches', i, 62, 4, .8)
    for t, m, d in ((0, 69, .55), (.6, 67, .3), (.9, 66, .3), (1.2, 63, .7), (1.95, 62, 1.8)): e.j('cors', 'cors', i + t, m, d, .75); e.j('celli', 'celli', i + t, m - 12, d, .85); e.j('violons', 'violons', i + t, m, d, .6)
    e.acc('chant', 'choeurStac', i, (45, 50, 54), 1.1, .6); e.acc('chant', 'choeurStac', i + 1.2, (46, 51, 55), .7, .55); e.acc('chant', 'choeurStac', i + 1.95, (38, 45, 50), 1.7, .55); e.j('taiko', 'taiko', i + 1.95, v=.6); e.j('basses', 'basses', i + 1.95, 38, 1.8, .8)
def egalite(e, i):  # une question sans réponse
    e.frappe(.05, .7, False, True); e.acc('cors', 'cors', .05, (50, 57, 62), .55, .8); e.frappe(i, .8, True, False); e.acc('cors', 'cors', i, (51, 58, 63), .6, .8); e.acc('chant', 'choeurStac', i, (51, 58, 63), .6, .7); e.acc('chant', 'choeurStac', i + .65, (50, 57, 63, 69), 1.4, .65); e.acc('violons2', 'violonsT', i + .65, (74, 75), 1.4, .6); e.j('cloches', 'cloches', i + .65, 69, 3, .6)
#            fonction, impact (s), durée (s), sonie
EVENEMENTS = dict(sum_normal=(normale, .11, 1.6, -18), sum_special=(speciale, .33, 2.4, -18), monster_appear=(outretombe, .35, 3.2, -18), sum_big=(puissante, .88, 4.6, -14.5), sum_fusion=(fusion, .98, 5.2, -14), sum_synchro=(synchro, .8, 5, -14), sum_xyz=(xyz, 1.08, 5.6, -14), sum_link=(lien, .62, 4.2, -14.5), sum_ritual=(rituel, .65, 5.2, -14.5),
    duel_start=(debut, 1.54, 5.8, -14), victory=(victoire, .76, 5.6, -14.5), defeat=(defaite, 1.48, 6.2, -16), draw_game=(egalite, .68, 4.4, -16))
if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True)
    for n in sys.argv[2:] or EVENEMENTS:
        f, i, duree, l = EVENEMENTS[n]; O.R = np.random.default_rng(1996); e = Ev(); f(e, i); y = e.M.mixer(l, -1.5)
        a = int((PRE + .025) * SR); y = y[a:a + int(duree * SR)].copy()  # 25 ms : silence que l'encodeur MP3 ajoute au début
        k = int(.012 * SR); y[:k] *= np.linspace(0, 1, k)[:, None]; k = int(min(1.4, duree * .45) * SR); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
        y *= min(O.db(l - O.sonie(y)), .87 / np.abs(y).max())
        m = lameenc.Encoder(); m.set_bit_rate(128); m.set_in_sample_rate(SR); m.set_channels(2); m.set_quality(2); m.silence(); open(f'{d}/{n}.mp3', 'wb').write(bytes(m.encode((y * 32767).astype('<i2').tobytes()) + m.flush()))
        z, sr = O.sf.read(f'{d}/{n}.mp3'); w = np.sqrt(np.convolve((z ** 2).mean(1), np.ones(441) / 441, 'same')); av = lambda t, u: w[int(t * sr):int(u * sr)]
        flux = np.array([w[int((t + .03) * sr)] - w[int(max(0, t - .02) * sr)] for t in np.arange(max(0, i - .3), i + .3, .005)]); print(f'{n}: {len(z) / sr:.2f} s, {O.sonie(z):.1f} LUFS, crête {np.abs(z).max():.2f}, impact voulu {i}, mesuré {max(0, i - .3) + flux.argmax() * .005:.2f}, avant/après {av(max(0, i - .2), i - .02).mean():.3f}/{av(i, i + .3).mean():.3f}, fin {np.abs(z[-400:]).max():.4f}', flush=True)

# « Le Sceau des Pharaons » : bande-son originale de Versus. Un seul thème, décliné partout.
# Mode : ré phrygien dominant (ré mib fa# sol la sib do), la couleur « Égypte antique ». Rythmes : maqsum et saïdi.
# Usage : python partitions.py <dossier de sortie> [morceau…]
import sys, os, numpy as np, lameenc
import orchestre as O
from orchestre import Inst, Coup, Choeur, Sub, Morceau, midi, SR
S, B, W, V = 'vsco/Strings/', 'vsco/Brass/', 'vsco/Woodwinds/', 'vcsl/'
MB, ID = V + 'Membranophones/Struck Membranophones/', V + 'Idiophones/Struck Idiophones/'
class Timbales:
    """les 5 fûts enregistrés sonnent à ces hauteurs réelles (mesurées)"""
    F = [41.49, 46.84, 49.52, 52.48, 54.62]
    def __init__(s): s.c = {}
    def note(s, m, d, v, decal=0):
        i = min(range(5), key=lambda i: abs(s.F[i] - m)); k = (i, m)
        if k not in s.c: s.c[k] = Coup(f'{MB}Timpani 1/Hit/Timpani{i + 1}_Hit_v[34]*', ton=m - s.F[i], duree=3)
        return s.c[k].note(m, d, v)
_i = {}
FAB = dict(
    violons=lambda: Inst(S + 'Violin Section/susVib', .12, .45, .12), violonsS=lambda: Inst(S + 'Violin Section/Spic', .003, .16, .012), violonsT=lambda: Inst(S + 'Violin Section/Trem', .1, .4, .03),
    altos=lambda: Inst(S + 'Viola Section/susvib', .12, .45, .08), altosS=lambda: Inst(S + 'Viola Section/spic', .003, .16, .004), celli=lambda: Inst(S + 'Cello Section/susvib', .08, .45, .04), celliS=lambda: Inst(S + 'Cello Section/spic', .003, .2, .012), celliT=lambda: Inst(S + 'Cello Section/trem', .1, .4, .03),
    basses=lambda: Inst(S + 'Solo Contrabass/SusVib', .06, .4, .02), bassesS=lambda: Inst(S + 'Solo Contrabass/Spic', .003, .25, .006), harpe=lambda: Inst(S + 'Harp', .002, 1.6, .02),
    cors=lambda: Inst(B + 'F Horn/sus', .04, .3, .02), corsS=lambda: Inst(B + 'F Horn/stac', .004, .2, .01), trombones=lambda: Inst(B + 'Tenor Trombone/sus', .03, .3, .02), trombonesS=lambda: Inst(B + 'Tenor Trombone/stac', .004, .2, .008),
    trompettes=lambda: Inst(B + 'Trumpet/sus', .02, .25, .01), trompettesS=lambda: Inst(B + 'Trumpet/stac', .004, .16, .006), tuba=lambda: Inst(B + 'Tuba/sus', .03, .3, .03),
    hautbois=lambda: Inst(W + 'Oboe/Vib', .04, .25, .02), flute=lambda: Inst(W + 'Flute/susvib', .06, .3, .04), oud=lambda: Inst(V + 'Chordophones/Composite Chordophones/Strumstick/Finger', .002, .5, .003), cithare=lambda: Inst(V + 'Chordophones/Zithers/Dan Tranh/Normal', .002, .7, .003),
    cloches=lambda: Inst(ID + 'Tubular Bells 1', .001, 3, .001), verres=lambda: Inst(V + 'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow', .8, 1.5, 0),
    choeurA=lambda: Choeur('a', 9, .2, .55), choeurO=lambda: Choeur('o', 9, .35, .7), choeurU=lambda: Choeur('u', 8, .6, 1), choeurStac=lambda: Choeur('a', 9, .035, .22), sub=Sub, timb=Timbales,
    doum=lambda: Coup(MB + 'Darbuka/Darbuka_1_hit_vl2*'), tek=lambda: Coup(MB + 'Darbuka/Darbuka_2_hit_vl2*', MB + 'Darbuka/Darbuka_3_hit_vl2*'), ka=lambda: Coup(MB + 'Darbuka/Darbuka_[45]_hit_vl2*'),
    cadreG=lambda: Coup(MB + 'Frame Drum/HDrumL_Hit_v3*', ton=-3), cadreP=lambda: Coup(MB + 'Frame Drum/HDrumS_Hit_v3*'), taiko=lambda: Coup(MB + 'Bass Drum 2/bassdrum_hit_f*.wav', ton=3, duree=2.2), toms=lambda: Coup(MB + 'Legacy Toms/tenor_lower/tenor_fff*', ton=-7, duree=1.4), tomsA=lambda: Coup(MB + 'Tom 1/Mallet/TomH_HitM_v4*', ton=-2, duree=1.4),
    sagates=lambda: Coup(ID + 'Finger Cymbals/*', duree=1.2), gong=lambda: Coup(ID + 'Gong 1/gong_f.wav', ton=-2, duree=11), gongD=lambda: Coup(ID + 'Gong 1/gong_mf.wav', duree=11), crash=lambda: Coup(ID + 'Clash Cymbals 1/cymbal_crash1_ff*', duree=4.5), tamb=lambda: Coup(ID + 'Tambourine 1/Tamb1_Hit*', duree=.5), carillon=lambda: Coup(ID + 'Bell Tree/Stroke/BellTree_Stroke_[13]_*', duree=5), enclume=lambda: Coup(ID + 'Anvil/Anvil_Hit1_v3*', duree=1.2),
    vague=lambda: Coup(ID + 'Suspended Cymbal 1/susCymb1_cresc_2s.wav', duree=5), vagueL=lambda: Coup(ID + 'Suspended Cymbal 1/susCymb1_cresc_4s.wav', duree=7), didg=lambda: Coup(V + 'Aerophones/Lip Aerophones/Didgeridoo/Didgeridoo1_Sus[28]*', duree=9))
def I(n):
    if n not in _i: _i[n] = FAB[n]()
    return _i[n]

# ---------- matière musicale ----------
AC = {'D': ('D', 'D F# A'), 'D5': ('D', 'D A'), 'Eb': ('Eb', 'Eb G Bb'), 'EbD': ('D', 'Eb G Bb'), 'Gm': ('G', 'G Bb D'), 'Cm': ('C', 'C Eb G'), 'Bb': ('Bb', 'Bb D F'), 'F': ('F', 'F A C'), 'D7b9': ('D', 'F# A C Eb')}
def pcs(a): return [midi(n + '0') % 12 for n in AC[a][1].split()]
def voix(a, bas, haut): return [m for m in range(bas, haut + 1) if m % 12 in pcs(a)]
def basse(a, bas=36): p = midi(AC[a][0] + '0') % 12; return bas + (p - bas) % 12
def lire(txt):
    """« D4:1.5 A4:.5 » → [(t, d, midi)]"""
    t, L = 0, []
    for x in txt.split():
        n, d = x.split(':'); d = float(d)
        if n != '-': L.append((t, d, midi(n)))
        t += d
    return L, t
# Le thème du Sceau : appel (quinte, sixte abaissée), puis descente orientale fa#-mib-ré.
THEME_A = lire('D4:1.5 A4:.5 Bb4:1 A4:1  G4:.5 F#4:.5 Eb4:1 F#4:2  G4:1.5 Bb4:.5 Eb5:1 D5:1  C5:.5 Bb4:.5 A4:3 '
               'D5:1.5 Bb4:.5 G4:1 Bb4:1  Eb5:1.5 D5:.5 C5:1 G4:1  Bb4:1.5 C5:.5 Bb4:1 G4:1  F#4:.5 G4:.5 A4:1 D4:2')[0]
HARM_A = 'D D Eb D Gm Cm Eb D'.split()
THEME_B = lire('Bb4:2 D5:2  Eb5:3 D5:1  D5:1.5 C5:.5 Bb4:2  A4:1 C5:3  D5:2 G5:2  F5:.5 Eb5:.5 D5:1 Bb4:2  C5:1.5 D5:.5 Eb5:2  D5:3 C5:.5 A4:.5')[0]
HARM_B = 'Gm Eb Bb F Gm Eb Cm D'.split()

def melodie(M, piste, inst, th, m0, tr=0, v=.7, lie=1.04, de=0, a=99):
    for t, d, m in th:
        if de * 4 <= t < a * 4: M.jouer(piste, I(inst), m0 * 4 + t, m + tr, d * lie, v + (.08 if t % 4 == 0 else 0) + (m - 69) * .006)
def tenues(M, piste, inst, harm, m0, bas, haut, v=.6, n=4, lie=1.02):
    prev = None
    for i, a in enumerate(harm):
        if a in ('-',): continue
        vs = voix(a, bas, haut); c = min((vs[j:j + n] for j in range(max(1, len(vs) - n + 1))), key=lambda x: abs(np.mean(x) - (prev or (bas + haut) / 2))); prev = np.mean(c)
        for m in c: M.jouer(piste, I(inst), (m0 + i) * 4, m, 4 * lie, v, jeu=.012)
def basses(M, harm, m0, v=.7, sub=.6, inst='basses', cel=True):
    for i, a in enumerate(harm):
        if a == '-': continue
        b = basse(a, 31 + 2)
        M.jouer('basses', I(inst), (m0 + i) * 4, b, 4.05, v)
        if cel: M.jouer('celli', I('celli'), (m0 + i) * 4, b + 12, 4.05, v)
        if sub: M.jouer('sub', I('sub'), (m0 + i) * 4, basse(a, 33), 3.9, sub)
def ostinato(M, piste, inst, harm, m0, bas, motif, pas=.5, v=.6, d=.4):
    for i, a in enumerate(harm):
        vs = voix(a, bas, bas + 26)
        for k in range(int(4 / pas)):
            x = motif[k % len(motif)]
            if x is None: continue
            acc = 1 if k * pas % 1 == 0 else .72
            m = vs[x] if isinstance(x, int) else vs[int(x[0])] + (1 if (vs[int(x[0])] + 1) % 12 in (3, 10, 7) else -1 if (vs[int(x[0])] - 1) % 12 in (0, 2, 6, 9) else 0)
            M.jouer(piste, I(inst), (m0 + i) * 4 + k * pas, m, pas * d / .5 * .5 + .05, v * acc)
def rythme(M, piste, inst, m0, n, coups, v=.8, un=1):
    """coups : « 0 1.5! 3 » en temps, ! = accent ; un = une mesure sur « un »"""
    L = [(float(c.strip('!')), '!' in c) for c in coups.split()]
    for i in range(0, n, un):
        for t, a in L: M.jouer(piste, I(inst), (m0 + i) * 4 + t, 0, 1, min(1, v * (1.25 if a else .85)), jeu=.004)
def maqsum(M, m0, n, v=.8, fin=True):
    rythme(M, 'darb', 'doum', m0, n, '0! 2', v); rythme(M, 'darb', 'tek', m0, n, '.5! 1.5! 3!', v * .8)
    if fin: rythme(M, 'darb', 'ka', m0, n, '.75 1.25 1.75 2.5 2.75 3.25 3.5 3.75', v * .42)
def saidi(M, m0, n, v=.9):
    rythme(M, 'darb', 'doum', m0, n, '0! 1.5 2!', v); rythme(M, 'darb', 'tek', m0, n, '.5! 3!', v * .85); rythme(M, 'darb', 'ka', m0, n, '.25 .75 1 1.25 1.75 2.25 2.5 2.75 3.25 3.5 3.75', v * .45)
def risha(M, t, m, d, v=.6, piste='oud'):
    """trémolo d'oud qui enfle"""
    n = int(d * 6)
    for k in range(n): M.jouer(piste, I('oud'), t + k * d / n, m, .3, v * (.45 + .55 * k / n))
def orne(M, t, m, d, v=.7, piste='oud', inst='oud'):
    """appoggiature orientale"""
    M.jouer(piste, I(inst), t - .12, m + (1 if m % 12 in (2, 9, 6) else 2), .12, v * .7); M.jouer(piste, I(inst), t, m, d, v)

def table(M):
    P = M.piste
    P('sub', 0, -29, 0, None, 120); P('basses', .18, -23, .15); P('celli', .3, -24, .28); P('altos', .12, -25, .32); P('violons', -.35, -22.5, .36, 160); P('violons2', -.12, -26, .36, 160)
    P('ostG', .3, -25, .18, 60); P('ostA', .05, -27, .22, 150); P('ostV', -.35, -25.5, .25, 180)
    P('cors', -.28, -21.5, .42); P('trombones', .32, -23, .32); P('trompettes', .2, -24, .36); P('tuba', .1, -26, .22); P('cuivresS', .1, -23.5, .3)
    P('choeurH', 0, -25, .5, 200); P('choeurB', 0, -25, .45, 90); P('chant', 0, -23, .42, 110)
    P('bois', -.15, -21, .45, 180); P('oud', .28, -22, .26, 90); P('harpe', -.4, -27, .4, 90); P('cloches', .25, -29, .5, 150); P('verres', 0, -33, .5, 250); P('didg', 0, -33, .3, 50, 900)
    P('darb', .1, -23, .16, 55); P('cadre', -.2, -25, .25, 45); P('taiko', 0, -21.5, .3, 32, 5000); P('toms', .15, -25, .28, 50); P('timb', -.1, -24.5, .32, 40); P('metal', 0, -28, .4, 220); P('gong', -.2, -30, .45, 40); P('sag', .4, -32, .35, 900)

# ---------- menus : « Le Seuil du temple » ----------
def menu():
    M = Morceau(72, 20); table(M); J = M.jouer; Z = 'D EbD D EbD'.split()
    basses(M, Z + HARM_A + HARM_B, 0, .5, .5); tenues(M, 'choeurB', 'choeurU', Z + HARM_A, 0, 50, 64, .5, 3); tenues(M, 'altos', 'altos', HARM_A + HARM_B, 4, 53, 67, .45, 3)
    for t in (0, 16): J('gong', I('gongD' if t else 'gong'), t, 0, 1, .8 if not t else .5)
    J('didg', I('didg'), 1, 0, 1, .7); J('didg', I('didg'), 9, 0, 1, .7); J('verres', I('verres'), 2, 74, 6, .5); J('verres', I('verres'), 10, 81, 5, .5)
    # l'oud ouvre la porte du tombeau
    for t, m, d in ((2, 62, 1.5), (3.5, 63, .5), (4, 66, 1), (5, 67, .5), (5.5, 66, .5), (6, 63, 1), (7, 62, 2), (10, 69, 1), (11, 70, .5), (11.5, 69, .5), (12, 67, .5), (12.5, 66, .5), (13, 63, 1), (14, 62, 1.6)): orne(M, t, m, d, .7)
    risha(M, 14.6, 57, 1.3, .5)
    # harpe en arpèges, comme des grains de sable
    for i, a in enumerate(HARM_A + HARM_B):
        vs = voix(a, 50, 86)
        for k, x in enumerate((0, 2, 3, 4, 5, 4, 3, 2)): J('harpe', I('harpe'), (4 + i) * 4 + k * .5, vs[x], 1.4, .42 + .06 * (k == 0) + .01 * i)
    melodie(M, 'bois', 'flute', THEME_A, 4, 0, .55, a=4); melodie(M, 'bois', 'hautbois', THEME_A, 4, 0, .6, de=4)
    melodie(M, 'cors', 'cors', THEME_A, 4, -12, .35, de=4)
    # la salle du trône s'illumine
    melodie(M, 'violons', 'violons', THEME_B, 12, 0, .7); melodie(M, 'cors', 'cors', THEME_B, 12, -12, .6); tenues(M, 'choeurH', 'choeurA', HARM_B[:7] + ['D5'], 12, 62, 77, .6, 3); tenues(M, 'choeurB', 'choeurO', HARM_B, 12, 48, 62, .6, 3)
    tenues(M, 'trombones', 'trombones', HARM_B[4:], 16, 46, 60, .4, 3)
    rythme(M, 'cadre', 'cadreG', 4, 16, '0! 2.5', .6); rythme(M, 'cadre', 'cadreP', 8, 12, '1.5 3 3.5', .4); rythme(M, 'taiko', 'taiko', 12, 8, '0!', .6); rythme(M, 'sag', 'sagates', 4, 16, '1 3', .5, 2)
    for t, m in ((48, 43), (56, 46), (64, 43), (72, 48), (76, 50)): J('timb', I('timb'), t, m, 2, .55)
    J('metal', I('vagueL'), 48 - 4.3, 0, 1, .8); J('metal', I('vagueL'), 64 - 4.3, 0, 1, .7); J('metal', I('carillon'), 48, 0, 1, .5); J('metal', I('crash'), 64, 0, 1, .45)
    for t, m in ((0, 62), (48, 67), (64, 67), (76, 62)): J('cloches', I('cloches'), t, m, 5, .5)
    return M, -16

# ---------- salons, équipes, préparation : « L'Arène s'éveille » ----------
def arene():
    M = Morceau(104, 24); table(M); J = M.jouer; Z = 'D D EbD D'.split(); H = Z + HARM_A + HARM_B + 'D EbD Cm D'.split()
    basses(M, H, 0, .6, .6, cel=False); maqsum(M, 0, 24, .8); rythme(M, 'cadre', 'cadreG', 0, 24, '0! 2', .7); rythme(M, 'sag', 'sagates', 0, 24, '1 3', .5); rythme(M, 'taiko', 'taiko', 4, 16, '0! 2.5 3', .7); rythme(M, 'toms', 'toms', 12, 8, '1.5 3 3.5!', .6)
    ostinato(M, 'ostG', 'celliS', H, 0, 48, [0, None, 0, 1, 0, None, 2, 1], .5, .6); ostinato(M, 'ostA', 'altosS', HARM_A + HARM_B, 4, 57, [0, 1, 2, 1, 3, 2, 1, 2], .5, .5); ostinato(M, 'ostV', 'violonsS', HARM_B, 12, 62, [0, 0, 1, 0, 2, 0, 1, 0], .25, .5)
    for b in (0, 2, 20, 22):
        for t, m, d in ((0, 62, .75), (.75, 63, .25), (1, 66, .5), (1.5, 67, .5), (2, 66, .5), (2.5, 63, .5), (3, 62, 1), (4, 69, .75), (4.75, 70, .25), (5, 69, .5), (5.5, 67, .5), (6, 66, .5), (6.5, 63, .5), (7, 62, .9)): J('oud', I('oud'), b * 4 + t, m, d, .75)
    melodie(M, 'cors', 'cors', THEME_A, 4, -12, .7); melodie(M, 'trompettes', 'trompettes', THEME_A, 4, 0, .5, de=4); melodie(M, 'bois', 'hautbois', THEME_A, 4, 0, .5, a=4)
    melodie(M, 'violons', 'violons', THEME_B, 12, 0, .75); melodie(M, 'cors', 'cors', THEME_B, 12, -12, .7); tenues(M, 'choeurH', 'choeurA', HARM_B, 12, 62, 77, .65, 3); tenues(M, 'choeurB', 'choeurO', HARM_A + HARM_B, 4, 50, 62, .55, 3); tenues(M, 'trombones', 'trombones', HARM_B, 12, 46, 60, .55, 3); tenues(M, 'altos', 'altos', HARM_A + HARM_B, 4, 55, 69, .5, 3)
    for b, m in ((4, 38), (8, 43), (12, 43), (14, 46), (16, 43), (18, 48), (19, 50), (20, 38)): J('timb', I('timb'), b * 4, m, 2, .7)
    for k in range(8): J('timb', I('timb'), 46 + k * .25, 45, 1, .3 + .07 * k)
    for b in (4, 12, 20): J('metal', I('vague'), b * 4 - 2.6, 0, 1, .8); J('metal', I('crash'), b * 4, 0, 1, .7)
    J('gong', I('gong'), 0, 0, 1, .7); J('gong', I('gong'), 80, 0, 1, .6); J('cloches', I('cloches'), 48, 67, 4, .6); J('cloches', I('cloches'), 80, 62, 4, .6)
    return M, -14.5

# ---------- duels : trois visages d'une même musique, calés mesure pour mesure ----------
HD = 'D EbD D Cm D EbD Cm D7b9'.split() + HARM_A + HARM_B + 'D D Eb D Gm Cm Eb D7b9'.split()
def duel():
    M = Morceau(128, 32); table(M); return M
def final(M, v=1):
    """relance commune aux trois versions : la boucle se referme sur un élan, pas sur un vide"""
    for k in range(12): M.jouer('timb', I('timb'), 125 + k * .25, 45 if k < 8 else 50, 1, (.25 + .05 * k) * v)
    M.jouer('metal', I('vague'), 128 - 3.25, 0, 1, .8 * v)
def duel_calme():
    M = duel(); J = M.jouer
    basses(M, HD, 0, .5, .6, cel=False); maqsum(M, 0, 32, .7); rythme(M, 'cadre', 'cadreG', 0, 32, '0! 2.5', .6); rythme(M, 'sag', 'sagates', 0, 32, '1 3', .5); rythme(M, 'taiko', 'taiko', 8, 24, '0!', .5)
    ostinato(M, 'ostG', 'celliS', HD, 0, 48, [0, None, 0, 0, '0', None, 0, 1], .5, .5); ostinato(M, 'ostA', 'altosS', HD[8:], 8, 57, [None, 1, 2, 1, None, 2, 1, 2], .5, .4)
    tenues(M, 'choeurB', 'choeurU', HD, 0, 50, 64, .5, 3); tenues(M, 'altos', 'altos', HARM_B, 16, 55, 69, .5, 3); tenues(M, 'violons2', 'violonsT', HD[:8], 0, 69, 81, .3, 2)
    for b in (0, 4):
        for t, m, d in ((0, 62, 1.5), (1.5, 63, .5), (2, 66, 1), (3, 63, .5), (3.5, 62, .5), (4, 67, 1.5), (5.5, 66, .5), (6, 63, 1), (7, 62, 1), (8, 69, 1), (9, 70, .5), (9.5, 69, .5), (10, 67, .5), (10.5, 66, .5), (11, 63, 1), (12, 60, .5), (12.5, 62, .5), (13, 63, .5), (13.5, 66, .5)): J('oud', I('oud'), b * 4 + t, m, d, .7)
        risha(M, b * 4 + 14, 62 if not b else 57, 1.8, .6)
    melodie(M, 'bois', 'hautbois', THEME_A, 8, 0, .55); melodie(M, 'cors', 'cors', THEME_B, 16, -12, .5); melodie(M, 'bois', 'flute', THEME_B, 16, 0, .55); melodie(M, 'oud', 'oud', THEME_A, 24, 0, .75); melodie(M, 'cithare' if 0 else 'harpe', 'cithare', THEME_A, 24, 12, .5)
    for b in (0, 8, 16, 24): J('gong', I('gongD'), b * 4, 0, 1, .55)
    for b, m in ((0, 62), (16, 67), (24, 62)): J('cloches', I('cloches'), b * 4, m, 4, .45)
    final(M, .6); return M, -13.5
def chant(M, m0, harm, v, lignes=(50, 57, 62)):
    """chœur scandé, comme une invocation"""
    for i, a in enumerate(harm):
        for t, dm, d in ((0, 0, .35), (.75, 0, .3), (1.5, 1, .35), (2, 0, .6), (3, 0, .3), (3.5, -2, .3)) if i % 2 == 0 else ((0, 0, .35), (.75, 0, .3), (1.5, 1, .35), (2, 4, .35), (2.5, 1, .35), (3, 0, .8)):
            if a[0] != 'D': dm = 0  # la broderie orientale n'est juste que sur la pédale de ré
            for l in lignes if a[0] == 'D' else voix(a, lignes[0], lignes[-1] + 2)[-4:]: M.jouer('chant', I('choeurStac'), (m0 + i) * 4 + t, l + (dm if l != 57 else {0: 0, 1: 1, -2: -2, 4: 0}[dm]), d, v + (.12 if t == 0 else 0))
def duel_combat():
    M = duel(); J = M.jouer
    basses(M, HD, 0, .75, .6, cel=False); saidi(M, 0, 32, .85); rythme(M, 'taiko', 'taiko', 0, 32, '0! 1.5 2.5! 3', .8); rythme(M, 'toms', 'toms', 0, 32, '.5 .75 1! 2 3.25 3.5!', .7); rythme(M, 'toms', 'tomsA', 16, 16, '1.75 2.25 3.75', .6); rythme(M, 'sag', 'tamb', 0, 32, '1 3', .6); rythme(M, 'cadre', 'cadreP', 0, 32, '.5 1.5 2.5 3.5', .6)
    ostinato(M, 'ostG', 'celliS', HD, 0, 48, [0, 0, 0, 1, 0, 0, '0', 1], .5, .85); ostinato(M, 'ostG', 'bassesS', HD, 0, 36, [0, 0, 0, 0, 0, 0, 0, 0], .5, .8); ostinato(M, 'ostA', 'altosS', HD, 0, 57, [0, 0, '0', 0, 1, 0, '0', 0], .25, .7); ostinato(M, 'ostV', 'violonsS', HD, 0, 62, [0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 1, 4, 3, 2, 1], .25, .75)
    chant(M, 0, HD[:8], .8)
    for i, a in enumerate(HD[:8]):
        for t in (0, .75, 1.5): [J('cuivresS', I('trombonesS'), i * 4 + t, m, .35, .85) for m in voix(a, 46, 60)[:3]]
    melodie(M, 'cors', 'cors', THEME_A, 8, -12, .9); melodie(M, 'trombones', 'trombones', THEME_A, 8, -12, .7); melodie(M, 'trompettes', 'trompettes', THEME_A, 8, 0, .7, de=4); tenues(M, 'choeurB', 'choeurO', HARM_A, 8, 50, 65, .7, 3)
    melodie(M, 'violons', 'violons', THEME_B, 16, 0, .9); melodie(M, 'violons2', 'violons', THEME_B, 16, 12, .6); melodie(M, 'cors', 'cors', THEME_B, 16, -12, .85); tenues(M, 'choeurH', 'choeurA', HARM_B, 16, 62, 77, .8, 3); tenues(M, 'choeurB', 'choeurO', HARM_B, 16, 48, 62, .75, 3); tenues(M, 'trombones', 'trombones', HARM_B, 16, 46, 60, .7, 3); tenues(M, 'tuba', 'tuba', HARM_B, 16, 34, 46, .7, 1)
    melodie(M, 'trompettes', 'trompettes', THEME_A, 24, 0, .85); melodie(M, 'cors', 'cors', THEME_A, 24, -12, .9); melodie(M, 'choeurH', 'choeurA', THEME_A, 24, 0, .75); melodie(M, 'choeurB', 'choeurA', THEME_A, 24, -12, .75); tenues(M, 'trombones', 'trombones', HD[24:], 24, 46, 60, .75, 3); tenues(M, 'tuba', 'tuba', HD[24:], 24, 34, 46, .7, 1)
    for i, a in enumerate(HD): J('timb', I('timb'), i * 4, {2: 50, 0: 48, 7: 43, 3: 51, 10: 46, 5: 41}[midi(AC[a][0] + '0') % 12], 2, .75)
    for b in (0, 8, 16, 24): J('metal', I('crash'), b * 4, 0, 1, .8); J('metal', I('vague'), b * 4 - 3.25, 0, 1, .7) if b else 0
    J('gong', I('gong'), 0, 0, 1, .7); J('gong', I('gong'), 64, 0, 1, .7); J('metal', I('crash'), 80, 0, 1, .6); final(M); return M, -11.5
def duel_danger():
    M = duel(); J = M.jouer
    basses(M, HD, 0, .85, .8, cel=False); saidi(M, 8, 24, .75); rythme(M, 'taiko', 'taiko', 0, 8, '0! .5 2! 2.5', .9); rythme(M, 'taiko', 'taiko', 8, 24, '0! .75 1.5! 2 2.75 3!', .85); rythme(M, 'toms', 'toms', 0, 32, '1 1.25 1.5! 3 3.25 3.5 3.75!', .75); rythme(M, 'cadre', 'cadreG', 0, 32, '0! .5', .8); rythme(M, 'metal', 'enclume', 8, 24, '1 3', .35)
    ostinato(M, 'ostG', 'celliS', HD, 0, 48, [0, 0, '0', 0, 0, 0, '0', 1], .25, .85); ostinato(M, 'ostG', 'bassesS', HD, 0, 36, [0, None, 0, 0, 0, None, 0, 0], .5, .85); ostinato(M, 'ostA', 'altosS', HD[8:], 8, 57, [0, '0', 0, 1, 0, '0', 0, 2], .25, .75)
    tenues(M, 'violons2', 'violonsT', HD, 0, 70, 84, .7, 2); tenues(M, 'celli', 'celliT', HD, 0, 50, 62, .7, 2); tenues(M, 'choeurB', 'choeurO', HD[:16], 0, 38, 53, .8, 3)
    # glas, et cuivres graves qui grondent
    for b in range(0, 32, 2): J('cloches', I('cloches'), b * 4, 62 if b % 4 == 0 else 63 if HD[b] in ('Eb', 'EbD', 'Cm') else 62, 4, .75)
    for i, a in enumerate(HD):
        if i < 8 or i >= 24:
            for t, d in ((0, 1.2), (1.5, .4), (2, 1.6)): [J('trombones', I('trombones'), i * 4 + t, m, d, .85) for m in (basse(a, 38), basse(a, 38) + 12)]
            J('tuba', I('tuba'), i * 4, basse(a, 33), 3.8, .8)
    chant(M, 8, HARM_A, .85, (50, 57, 62, 69)); melodie(M, 'cors', 'cors', THEME_A, 8, -12, .95); melodie(M, 'trombones', 'trombones', THEME_A, 8, -24, .8)
    melodie(M, 'violons', 'violons', THEME_B, 16, 0, .95); melodie(M, 'cors', 'cors', THEME_B, 16, -12, .95); melodie(M, 'trompettes', 'trompettes', THEME_B, 16, 0, .7, de=4); tenues(M, 'choeurH', 'choeurA', HARM_B, 16, 62, 79, .9, 3); tenues(M, 'choeurB', 'choeurO', HARM_B, 16, 48, 62, .85, 3); tenues(M, 'trombones', 'trombones', HARM_B, 16, 46, 60, .85, 3); tenues(M, 'tuba', 'tuba', HARM_B, 16, 34, 46, .8, 1)
    chant(M, 24, HD[24:], .9, (50, 57, 62, 69)); melodie(M, 'trompettes', 'trompettes', THEME_A, 24, 0, .95); melodie(M, 'cors', 'cors', THEME_A, 24, -12, .95); ostinato(M, 'ostV', 'violonsS', HD[24:], 24, 62, [3, 2, 1, 0, 3, 2, 1, 0], .25, .85)
    for i, a in enumerate(HD): [J('timb', I('timb'), i * 4 + t, {2: 50, 0: 48, 7: 43, 3: 51, 10: 46, 5: 41}[midi(AC[a][0] + '0') % 12], 2, .8) for t in (0, 1.5)]
    for b in (0, 8, 16, 24): J('metal', I('crash'), b * 4, 0, 1, .9); J('metal', I('vague'), b * 4 - 3.25, 0, 1, .8) if b else 0
    for b in (0, 8, 24): J('gong', I('gong'), b * 4, 0, 1, .9)
    final(M); return M, -11.5

MORCEAUX = dict(menu=menu, arene=arene, duel_calme=duel_calme, duel_combat=duel_combat, duel_danger=duel_danger)
MARGE = .5  # s de musique répétée avant et après la boucle : l'appli boucle au milieu, donc aucun silence d'encodage MP3
def mp3(y, f, kbps=128):
    k = int(MARGE * SR); y = np.concatenate([y[-k:], y, y[:k]]); e = lameenc.Encoder(); e.set_bit_rate(kbps); e.set_in_sample_rate(SR); e.set_channels(2); e.set_quality(2); e.silence()
    open(f, 'wb').write(bytes(e.encode((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()) + e.flush()))
if __name__ == '__main__':
    sortie = sys.argv[1]; os.makedirs(sortie, exist_ok=True)
    for n in sys.argv[2:] or MORCEAUX:
        O.R = np.random.default_rng(1996); M, l = MORCEAUX[n](); y = M.mixer(l); mp3(y, f'{sortie}/{n}.mp3')
        sf = O.sf; sf.write(f'{sortie}/{n}.wav', y, SR, subtype='PCM_16'); saut = np.abs(y[0] - y[-1]).max(); pas = np.percentile(np.abs(np.diff(y, axis=0)), 99.9)
        X = np.abs(np.fft.rfft(y.mean(1))) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); b = [10 * np.log10(X[(f >= a) & (f < c)].sum() / X.sum()) for a, c in ((20, 80), (80, 250), (250, 800), (800, 2500), (2500, 6000), (6000, 16000))]
        L = [O.sonie(y[int(i * 4 * M.b * SR):int((i + 4) * 4 * M.b * SR)]) for i in range(0, M.mes, 4)]
        print(f'{n}: boucle {M.N / SR:.6f} s, {O.sonie(y):.1f} LUFS, crête {np.abs(y).max():.2f}, raccord {saut:.4f} (pas normal max {pas:.4f}), L/R {np.corrcoef(y.T)[0, 1]:.2f}, {os.path.getsize(f"{sortie}/{n}.mp3") // 1024} Ko')
        print('   bandes dB (80/250/800/2k5/6k/16k)', np.round(b, 1).tolist(), '\n   intensité par 4 mesures', np.round(L, 1).tolist(), flush=True)

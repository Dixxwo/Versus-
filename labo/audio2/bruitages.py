# Bruitages du « Sceau des Pharaons » : cartes, combat, effets, interface. Papier et pierre synthétisés, le reste joué par l'orchestre.
# Le niveau (RMS maximal sur 10 ms) reprend celui des anciens sons : l'équilibre du jeu ne bouge pas. Usage : python bruitages.py <sortie> [nom…]
import sys, os, numpy as np, lameenc
import orchestre as O
from orchestre import SR, signal
from partitions import I, _i, table, Morceau
from evenements import Ev, PRE
class Papier:
    """glissement de carte : souffle filtré dont la hauteur va de f0 à f1, avec le grain irrégulier du carton"""
    def __init__(s, f0, f1, bosse=.4): s.f0, s.f1, s.b = f0, f1, bosse
    def note(s, m, d, v, decal=0):
        n = int(d * SR); t = np.linspace(0, 1, n); y = O.R.normal(0, 1, (n, 2)); out = np.zeros((n, 2)); F = np.geomspace(s.f0, s.f1, 6)
        for k, f in enumerate(F):  # fondu entre 6 filtres : le balayage
            w = np.clip(1 - np.abs(t * 5 - k), 0, 1); out += signal.sosfilt(signal.butter(2, [f * .6 / (SR / 2), min(f * 1.7, 20000) / (SR / 2)], 'band', output='sos'), y, axis=0) * w[:, None]
        g = np.interp(np.arange(n), np.arange(0, n + 90, 90), O.R.uniform(.35, 1, len(np.arange(0, n + 90, 90)))); e = np.where(t < s.b, (t / s.b) ** 1.5, ((1 - t) / (1 - s.b)) ** 2)
        out *= (g * e)[:, None]; return out / (np.abs(out).max() + 1e-9) * .5 * v
class Pierre:
    """petit choc de pierre taillée : quelques modes très amortis"""
    def __init__(s, *modes, dec=.012): s.m, s.d = modes, dec
    def note(s, m, d, v, decal=0):
        t = np.arange(int(.12 * SR)) / SR; y = sum(np.sin(2 * np.pi * f * t + k) * np.exp(-t / (s.d / (1 + .35 * k))) / (1 + .5 * k) for k, f in enumerate(s.m)); y += O.R.normal(0, .5, len(t)) * np.exp(-t / .0012)
        y *= np.clip(t / .0006, 0, 1); return np.repeat(y[:, None], 2, 1) / np.abs(y).max() * .5 * v
_i.update(glisse=Papier(1800, 5200), glisseBas=Papier(4200, 1200), pose=Papier(3000, 900, .15), pli=Papier(2500, 7500, .7), vent=Papier(350, 2600, .75), ventBas=Papier(2400, 220, .25), eclat=Papier(6500, 700, .03),
    clic=Pierre(1150, 2470, 3900), clicH=Pierre(2100, 4300, 6700, dec=.006), clicB=Pierre(520, 1240, 2300, dec=.02), jeton=Pierre(3100, 5700, 8900, dec=.004))
def T(e):
    P = e.M.piste; P('p', 0, -20, .03, 250); P('c', 0, -19, 0, 200); P('n', 0, -23, .15, 150); P('bas', 0, -17, .1, 35); P('metal', 0, -27, .2, 220); P('gong', -.2, -31, .3, 40)
U, C = 'c', 'p'
def ui(*l): return lambda e: [e.j(*x) for x in l]
def eboule(e, t, n=9, d=.5):  # la pierre qui se brise
    e.j('p', 'eclat', t, d=d, v=.9)
    for k in range(n): e.j('c', ('clicB', 'clic', 'clicH')[k % 3], t + d * (k / n) ** 1.4, v=.9 - .07 * k)
def f_declare(e): e.j('bas', 'taiko', .01, v=.8); e.acc('cuivresS', 'trombonesS', .01, (38, 45, 50), .3, .95); e.acc('cuivresS', 'corsS', .12, (51, 57), .35, .9); e.j('metal', 'enclume', .01, v=.4)
def f_launch(e): e.j('p', 'vent', 0, d=.42, v=1); e.j('bas', 'toms', .02, v=.6); e.suite('ostA', 'altosS', 0, (62, 63, 66, 69), .05, .07, .9)
def f_energy(e): e.suite('ostV', 'violonsS', 0, (74, 75, 78, 81, 82, 86), .045, .08, .9); e.j('p', 'vent', 0, d=.6, v=.7); e.j('sag', 'sagates', .2, v=.8)
def f_clash(e): e.j('bas', 'taiko', .015, v=1); e.j('metal', 'enclume', .015, v=1); e.j('metal', 'crash', .015, v=.8); e.j('timb', 'timb', .015, 38, 1, .9); eboule(e, .02, 6, .35); e.acc('cuivresS', 'trombonesS', .015, (38, 45), .25, .9)
def f_direct(e): e.frappe(.02, 1); eboule(e, .03, 9, .7); e.acc('chant', 'choeurStac', .02, (50, 57, 63), .7, .9); e.acc('trombones', 'trombones', .02, (38, 45, 51), .7, .95); e.j('bas', 'taiko', .24, v=.7); e.j('timb', 'timb', .24, 38, 1, .7)
def f_detruit(e): eboule(e, .005, 9, .45); e.j('bas', 'toms', .01, v=.9); e.j('bas', 'cadreG', .01, v=.8)
def f_epique(e): e.j('metal', 'vague', 1.02 - 1.53, v=.9); [e.j('timb', 'timb', k * .125, 45, .3, .3 + .07 * k) for k in range(8)]; e.frappe(1.02, 1); eboule(e, 1.03, 12, 1); e.acc('chant', 'choeurStac', 1.02, (45, 51, 57, 63), .9, .95); e.acc('trombones', 'trombones', 1.02, (38, 45, 51), 1, .95); e.acc('chant', 'choeurStac', 2, (38, 45, 50), 1.2, .7)
def f_masse(e): e.j('p', 'vent', .2, d=1, v=.8); e.j('metal', 'vague', 1.2 - 1.53, v=.9); [(e.j('bas', 'taiko', 1.2 + t, v=1 - t / 3), eboule(e, 1.2 + t, 8, .6)) for t in (0, .28, .6)]; e.frappe(1.2, 1); e.acc('trombones', 'trombones', 1.2, (38, 45, 51), 1.6, .95); e.acc('chant', 'choeurStac', 1.2, (50, 57, 63, 66), 1.5, .85); e.j('cloches', 'cloches', 1.8, 62, 3, .7)
def f_dgros(e): e.frappe(.01, 1, False); e.acc('trombones', 'trombones', .01, (38, 39, 45), .6, .95); e.j('bas', 'taiko', .2, v=.8); e.suite('celli', 'celliS', .05, (57, 55, 54, 51, 50, 45), .09, .12, .8, 0); e.acc('chant', 'choeurStac', .01, (45, 51), .5, .7)
def f_sort(e): e.suite('harpe', 'harpe', 0, (62, 66, 69, 74, 78, 81), .07, 1, .85); e.j('p', 'vent', 0, d=.5, v=.35); e.acc('chant', 'choeurStac', .44, (66, 69, 74), .6, .75); e.j('metal', 'carillon', .4, v=.6); e.j('sag', 'sagates', .44, v=.8); e.acc('oud', 'oud', .44, (50, 62), .8, .7)
def f_piege(e): e.j('metal', 'enclume', .005, v=.8); e.j('c', 'clicB', .005, v=1); e.acc('cuivresS', 'trombonesS', .01, (38, 44, 51), .3, .95); e.suite('harpe', 'cithare', .06, (75, 74, 70, 69, 63, 62), .06, .4, .85, 0); e.acc('celli', 'celliT', .05, (50, 51), .8, .8); e.j('bas', 'taiko', .01, v=.8)
def f_effet(e): e.acc('oud', 'oud', .1, (50, 57, 62), .8, .9); e.suite('harpe', 'cithare', 0, (69, 70, 74), .05, .7, .8); e.j('bas', 'cadreG', .11, v=.9); e.acc('chant', 'choeurStac', .11, (50, 57), .4, .7)
def f_nie(e): e.j('metal', 'enclume', .005, v=1); e.j('p', 'ventBas', 0, d=.6, v=.8); e.acc('cuivresS', 'trombonesS', .01, (44, 50, 51), .25, .95); e.suite('ostG', 'celliS', .08, (63, 62, 58, 57, 51, 50), .06, .1, .9, 0); e.j('gong', 'gong', .01, v=.5)
#   nom : (dossier, durée, RMS max, écriture)
B = dict(
    ui_click=(.1, .19, ui((U, 'clic', 0, 0, 1, .9))), ui_click_main=(.7, .18, ui((U, 'clicB', 0, 0, 1, .9), ('n', 'oud', .005, 62, .3, .7), ('n', 'harpe', .005, 74, .4, .5))), ui_hover=(.07, .22, ui((U, 'clicH', 0, 0, 1, .7))), ui_back=(.16, .21, ui((U, 'clicB', 0, 0, 1, .9))),
    ui_confirm=(1.1, .22, ui(('n', 'harpe', 0, 69, .5, .8), ('n', 'harpe', .08, 74, .8, .9), (U, 'clic', 0, 0, 1, .4), ('sag', 'sagates', .08, 0, 1, .5))), ui_error=(.35, .3, ui(('n', 'oud', 0, 51, .15, .9), ('n', 'oud', .09, 50, .2, .9), (U, 'clicB', 0, 0, 1, .8))),
    ui_notify=(1.9, .2, ui(('n', 'harpe', 0, 74, 1, .8), ('n', 'harpe', .13, 81, 1.2, .9), ('cloches', 'cloches', .13, 74, 1.5, .5))), ui_open=(.6, .18, ui((C, 'pli', 0, 0, .16, .6), ('n', 'harpe', .04, 62, .4, .7), ('n', 'harpe', .09, 69, .4, .7))), ui_close=(.35, .2, ui((C, 'glisseBas', 0, 0, .16, .6), (U, 'clicB', .12, 0, 1, .8))),
    ui_select=(.55, .19, ui((U, 'clic', 0, 0, 1, .7), ('n', 'harpe', .003, 69, .4, .6))), ui_tab=(.09, .17, ui((U, 'clicH', 0, 0, 1, .8), (U, 'clic', .012, 0, 1, .4))), ui_scroll=(.05, .13, ui((U, 'jeton', 0, 0, 1, .7))), ui_toggle_on=(.3, .24, ui((U, 'clicB', 0, 0, 1, .7), (U, 'clic', .045, 0, 1, .9), ('n', 'harpe', .045, 74, .15, .4))), ui_toggle_off=(.3, .24, ui((U, 'clic', 0, 0, 1, .7), (U, 'clicB', .045, 0, 1, .9), ('n', 'harpe', .045, 62, .15, .4))),
    card_draw=(.5, .19, ui((C, 'pli', 0, 0, .13, .9), (C, 'glisse', .08, 0, .2, .5), (U, 'jeton', .11, 0, 1, .4))), card_to_hand=(.8, .2, ui((C, 'glisse', 0, 0, .2, .9), ('n', 'harpe', .1, 74, .5, .6), ('n', 'harpe', .15, 78, .5, .5))), card_select=(.08, .17, ui((U, 'clicH', 0, 0, 1, .6), (C, 'pose', 0, 0, .04, .5))), card_move=(.26, .22, ui((C, 'glisse', 0, 0, .22, .9))),
    card_place=(.5, .25, ui((C, 'glisseBas', 0, 0, .1, .4), (U, 'clicB', .085, 0, 1, 1), ('bas', 'cadreG', .09, 0, 1, .7))), card_gy=(1.7, .34, ui((C, 'ventBas', 0, 0, .45, .7), ('bas', 'taiko', .25, 0, 1, .7), ('chant', 'choeurStac', .25, 45, .35, .5), ('gong', 'gongD', .22, 0, 1, .5))),
    card_banish=(2.4, .27, ui((C, 'vent', 0, 0, .3, .9), ('verres', 'verres', 0, 81, .8, .8), ('harpe', 'cithare', .14, 75, .5, .8), ('harpe', 'cithare', .2, 74, .8, .7), ('metal', 'carillon', .1, 0, 1, .6), ('chant', 'choeurStac', .14, 63, .35, .5))), card_destroy=(1.1, .22, f_detruit), card_flip_up=(.55, .17, ui((C, 'pli', 0, 0, .12, .9), (U, 'clic', .1, 0, 1, .5), ('n', 'harpe', .1, 69, .3, .5))), card_flip_down=(.26, .19, ui((C, 'glisseBas', 0, 0, .14, .8), (U, 'clicB', .125, 0, 1, .7))),
    card_activate=(1.3, .24, ui((C, 'pli', 0, 0, .14, .5), ('harpe', 'harpe', .1, 62, .8, .8), ('harpe', 'harpe', .14, 69, .8, .8), ('harpe', 'harpe', .18, 74, .8, .8), ('sag', 'sagates', .12, 0, 1, .7))), card_equip=(1.05, .25, ui(('metal', 'enclume', .005, 0, 1, .6), (U, 'clicB', .005, 0, 1, .9), ('n', 'oud', .01, 50, .5, .8), ('n', 'oud', .08, 57, .5, .8))),
    card_remove=(.95, .25, ui((C, 'vent', 0, 0, .28, .9), ('n', 'oud', .15, 57, .3, .7), ('n', 'oud', .22, 50, .4, .6))), card_shuffle=(.7, .13, lambda e: [e.j(C, 'pli' if k % 2 else 'pose', k * .055 + .008 * (k % 3), d=.07, v=.55 + .4 * (k in (6, 7))) for k in range(11)]), card_to_deck=(.35, .17, ui((C, 'glisseBas', 0, 0, .2, .8), (U, 'clicB', .19, 0, 1, .6))), card_reveal=(1.8, .27, ui((C, 'pli', 0, 0, .2, .5), ('harpe', 'harpe', .1, 69, 1, .7), ('harpe', 'harpe', .2, 74, 1, .9), ('chant', 'choeurStac', .2, 69, .35, .5), ('sag', 'sagates', .2, 0, 1, .7))),
    atk_declare=(1.4, .5, f_declare), atk_launch=(.9, .32, f_launch), atk_energy=(1.1, .28, f_energy), atk_clash=(2.1, .54, f_clash), atk_destroy=(1.6, .32, lambda e: (f_detruit(e), e.j('metal', 'enclume', .005, v=.6), e.j('bas', 'taiko', .01, v=.8))), atk_direct=(3.1, .54, f_direct), destroy_epic=(4.4, .54, f_epique), mass_destroy=(5, .5, f_masse),
    atk_effect=(1.3, .24, ui((C, 'vent', 0, 0, .35, .7), ('harpe', 'cithare', 0, 74, .5, .9), ('harpe', 'cithare', .05, 78, .5, .9), ('sag', 'sagates', .01, 0, 1, .8))), atk_negate=(1.2, .33, ui(('metal', 'enclume', .005, 0, 1, 1), ('bas', 'cadreG', .01, 0, 1, .9), ('cuivresS', 'corsS', .01, 51, .25, .8), ('cuivresS', 'corsS', .14, 50, .3, .8), (C, 'ventBas', 0, 0, .4, .6))),
    dmg_small=(.85, .42, ui(('bas', 'taiko', .005, 0, 1, .9), ('bas', 'toms', .005, 0, 1, .8), (U, 'clicB', .005, 0, 1, .7))), dmg_big=(3.2, .56, f_dgros), battle_end=(2.1, .35, ui(('bas', 'taiko', .08, 0, 1, .7), ('gong', 'gongD', .02, 0, 1, .8), ('cors', 'cors', .06, 50, .9, .8), ('cors', 'cors', .06, 57, .9, .8))),
    lp_down=(.65, .3, lambda e: [e.j('c', 'clic' if k % 2 else 'clicB', k * .06, v=.9 - .05 * k) or e.j('n', 'cithare', k * .06, m, .06, .7) for k, m in enumerate((74, 70, 69, 66, 63, 62, 58, 57, 50))]), lp_up=(1.4, .23, lambda e: (e.suite('harpe', 'harpe', 0, (62, 66, 69, 74, 78), .055, .7, .9), e.j('sag', 'sagates', .22, v=.6), e.acc('chant', 'choeurStac', .2, (69, 74), .3, .4))),
    act_spell=(2.4, .29, f_sort), act_trap=(1.8, .42, f_piege), act_effect=(1.8, .42, f_effet), chain_link=(1.3, .25, ui(('metal', 'enclume', .005, 0, 1, .7), (U, 'clicB', .005, 0, 1, .8), ('n', 'oud', .01, 62, .6, .8), (U, 'clic', .09, 0, 1, .7), ('n', 'oud', .09, 69, .6, .7))), chain_resolve=(1.5, .3, lambda e: (e.suite('harpe', 'harpe', 0, (81, 78, 74, 69), .04, .6, .8, 0), e.j('bas', 'cadreG', .06, v=.7), e.acc('chant', 'choeurStac', .06, (62, 69), .35, .6))), negate=(1.8, .42, f_nie))
if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True)
    for n in sys.argv[2:] or B:
        duree, cible, f = B[n]; O.R = np.random.default_rng(1996); e = Ev(); e.M = Morceau(60, 2 if duree < 3 else 3); table(e.M); T(e); f(e); y = e.M.mixer(-20, 6, False)
        a = int((PRE + (.023 if n in ('card_place', 'card_gy') else -.003)) * SR); y = y[a:a + int(duree * SR)].copy(); k = 88; y[:k] *= np.linspace(0, 1, k)[:, None]; k = int(min(1, duree * .45) * SR); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
        rm = lambda z: np.sqrt(np.convolve((z ** 2).mean(1), np.ones(441) / 441, 'same')); y *= cible / rm(y).max(); c = np.abs(y).max()
        if c > .87: y = O.limiteur(y, .85)
        m = lameenc.Encoder(); m.set_bit_rate(128); m.set_in_sample_rate(SR); m.set_channels(2); m.set_quality(2); m.silence(); open(f'{d}/{n}.mp3', 'wb').write(bytes(m.encode((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()) + m.flush()))
        z, sr = O.sf.read(f'{d}/{n}.mp3'); w = rm(z); print(f'{n}: {len(z) / sr:.2f}s rms {w.max():.2f}/{cible} crête {np.abs(z).max():.2f} (avant limite {c:.2f}) début@{np.argmax(w > w.max() * .3) / sr:.3f} max@{w.argmax() / sr:.2f}', flush=True)

# Recettes des bruitages de Versus. Chaque son : (id, dossier, nom français, quand on l'entend, fonction)
from dsp import *

S = []


def snd(id_, folder, label, when):
    def deco(fn):
        S.append((id_, folder, label, when, fn)); return fn
    return deco


# Identité commune : une « note » de Versus en ré mineur (D = 146.8 Hz), métal sombre + énergie
D2, A2, D3, F3, A3, D4, F4, A4, D5 = 73.4, 110, 146.8, 174.6, 220, 293.7, 349.2, 440, 587.3

# ======================= INTERFACE =======================
@snd('ui_click', 'ui', 'Clic standard', 'Tous les boutons simples (secondaires, liens, icônes)')
def _():
    body = osc(glide(1900, 1300, 0.05), 0.05, 'tri') * expdec(0.05, 0.012)
    return mix((click(0.004, 4000), 0, 0.5), (body, 0.001, 0.35), (osc(D5 * 2, 0.06) * expdec(0.06, 0.02), 0.002, 0.12))

@snd('ui_click_main', 'ui', 'Bouton important', 'Boutons dorés principaux (Commencer, Valider, Jouer…)')
def _():
    a = mix((click(0.005, 2500), 0, 0.5), (osc(glide(1300, 900, 0.09), 0.09, 'tri') * expdec(0.09, 0.025), 0.001, 0.4),
            (bell(D5, 0.35, decay=0.12), 0.004, 0.18), (thump(140, 0.08), 0, 0.25))
    return reverb(a, 0.18, 0.8, 6000)

@snd('ui_hover', 'ui', 'Sélection / survol', 'Quand un élément est mis en avant (carte touchée, choix surligné)')
def _():
    return mix((osc(glide(2400, 2900, 0.04), 0.04) * env(0.04, 0.004, 0.036), 0, 0.25), (click(0.003, 6000), 0, 0.15))

@snd('ui_confirm', 'ui', 'Validation', 'Une action est validée (enregistrer, confirmer un choix)')
def _():
    a = mix((bell(A4, 0.5, decay=0.15), 0, 0.3), (bell(D5, 0.6, decay=0.18), 0.07, 0.35), (click(0.004, 3000), 0, 0.3))
    return reverb(a, 0.25, 1.0, 7000)

@snd('ui_back', 'ui', 'Annulation / retour', 'Boutons Retour, Annuler, Fermer')
def _():
    a = osc(glide(900, 520, 0.09), 0.09, 'tri') * expdec(0.09, 0.03)
    return mix((a, 0, 0.4), (click(0.004, 2500), 0, 0.3), (whoosh(0.09, 3000, 900, q=0.8), 0, 0.12))

@snd('ui_open', 'ui', 'Ouverture d’un menu', 'Une fenêtre ou un menu s’ouvre')
def _():
    w = whoosh(0.22, 500, 3500, q=0.7)
    return reverb(mix((w, 0, 0.35), (osc(glide(400, 800, 0.15), 0.15, 'tri') * env(0.15, 0.03, 0.12), 0.03, 0.15), (click(0.004, 3500), 0.15, 0.2)), 0.15, 0.6)

@snd('ui_close', 'ui', 'Fermeture d’une fenêtre', 'Une fenêtre ou un menu se ferme')
def _():
    w = whoosh(0.18, 3000, 500, q=0.7)
    return mix((w, 0, 0.32), (osc(glide(700, 380, 0.12), 0.12, 'tri') * env(0.12, 0.005, 0.11), 0.02, 0.14), (thump(110, 0.06), 0.13, 0.2))

@snd('ui_toggle_on', 'ui', 'Réglage activé', 'Un interrupteur passe sur ON')
def _():
    return mix((click(0.004, 3000), 0, 0.35), (osc(D5, 0.08) * expdec(0.08, 0.025), 0.005, 0.25), (osc(A4 * 2, 0.1) * expdec(0.1, 0.03), 0.04, 0.25))

@snd('ui_toggle_off', 'ui', 'Réglage désactivé', 'Un interrupteur passe sur OFF')
def _():
    return mix((click(0.004, 3000), 0, 0.35), (osc(A4 * 2, 0.08) * expdec(0.08, 0.025), 0.005, 0.22), (osc(D5 / 1.0, 0.1) * expdec(0.1, 0.03) * 0.8, 0.04, 0.0), (osc(F4, 0.1) * expdec(0.1, 0.03), 0.04, 0.25))

@snd('ui_select', 'ui', 'Confirmation d’une sélection', 'Tu choisis une carte ou une zone dans une liste')
def _():
    return reverb(mix((click(0.004, 3000), 0, 0.3), (bell(F4 * 2, 0.35, decay=0.1), 0, 0.25), (osc(D5 * 2, 0.12) * expdec(0.12, 0.04), 0.03, 0.1)), 0.15, 0.6)

@snd('ui_notify', 'ui', 'Notification importante', 'Invitation, demande d’ami, message important')
def _():
    a = mix((bell(D5, 1.0, decay=0.35), 0, 0.3), (bell(A4, 1.0, decay=0.3), 0.12, 0.25), (bell(F4 * 2, 1.0, decay=0.3), 0.24, 0.22), (shimmer(0.8, 2500, 8, 3), 0.1, 0.05))
    return reverb(a, 0.3, 1.6, 6500)

@snd('ui_error', 'ui', 'Erreur / action impossible', 'Choix refusé, action interdite')
def _():
    b = osc(glide(180, 150, 0.22), 0.22, 'square') * env(0.22, 0.005, 0.08, 0.6, 0.12, sus=0.02)
    b2 = osc(glide(190, 158, 0.22), 0.22, 'square') * env(0.22, 0.005, 0.08, 0.6, 0.12, sus=0.02)
    return mix((filt(b + b2, 'lp', 1400), 0, 0.3), (thump(90, 0.12), 0, 0.3))

@snd('ui_tab', 'ui', 'Changement d’onglet', 'Barre de navigation, onglets, sélecteurs')
def _():
    return mix((paper(0.05, 3500), 0, 0.4), (osc(glide(1500, 1700, 0.05), 0.05, 'tri') * expdec(0.05, 0.015), 0.003, 0.25))

@snd('ui_scroll', 'ui', 'Défilement / navigation', 'Quand une liste ou un carrousel s’arrête sur un élément')
def _():
    return mix((click(0.003, 5000), 0, 0.3), (osc(3200, 0.02) * expdec(0.02, 0.006), 0, 0.12))

# ======================= CARTES =======================
def card_slide(d=0.16, hi=3000, seed=0):
    global rng
    return filt(mix((whoosh(d, hi * 0.5, hi * 1.6, q=1.0, color='pink'), 0, 0.8), (paper(d * 0.7, hi), 0, 0.5)), 'lp', 7000)

@snd('card_draw', 'cards', 'Pioche d’une carte', 'Une carte quitte le Deck vers la main')
def _():
    a = mix((paper(0.06, 2800), 0, 0.6), (card_slide(0.2, 2600), 0.03, 0.5), (click(0.004, 3000), 0.21, 0.35), (osc(D5, 0.25) * expdec(0.25, 0.08), 0.2, 0.05))
    return reverb(a, 0.12, 0.6, 7000)

@snd('card_to_hand', 'cards', 'Carte ajoutée à la main', 'Une carte rejoint la main (recherche, retour…)')
def _():
    a = mix((card_slide(0.18, 2200), 0, 0.5), (click(0.004, 2500), 0.17, 0.35), (bell(A4 * 2, 0.4, decay=0.12), 0.17, 0.12), (shimmer(0.4, 3000, 5, 4), 0.12, 0.05))
    return reverb(a, 0.15, 0.7, 7000)

@snd('card_select', 'cards', 'Carte sélectionnée', 'Tu touches une carte (main, terrain)')
def _():
    return mix((paper(0.035, 4000), 0, 0.5), (osc(glide(1100, 1400, 0.05), 0.05, 'tri') * expdec(0.05, 0.015), 0.002, 0.2))

@snd('card_move', 'cards', 'Carte déplacée', 'Une carte change de place')
def _():
    return mix((card_slide(0.22, 2400), 0, 0.6), (click(0.003, 3000), 0.2, 0.25))

@snd('card_place', 'cards', 'Carte posée sur le terrain', 'Une carte est posée face cachée (Magie/Piège ou monstre)')
def _():
    a = mix((card_slide(0.1, 2600), 0, 0.4), (click(0.006, 1500, 'pink'), 0.09, 0.7), (thump(120, 0.12), 0.09, 0.45))
    return reverb(a, 0.12, 0.5, 5000)

@snd('sum_normal', 'cards', 'Invocation normale', 'Un monstre est Invoqué Normalement')
def _():
    a = mix((card_slide(0.12, 2400), 0, 0.4), (thump(95, 0.35), 0.11, 0.8), (click(0.006, 1200, 'pink'), 0.11, 0.6),
            (whoosh(0.35, 300, 1500, q=0.8), 0.1, 0.3), (bell(D4, 0.8, decay=0.25), 0.12, 0.12))
    return reverb(a, 0.2, 1.2, 5000)

@snd('sum_special', 'cards', 'Invocation spéciale', 'Un monstre arrive par Invocation Spéciale')
def _():
    r = riser(0.35, 300, 2500)
    a = mix((r, 0, 0.35), (thump(85, 0.45), 0.33, 0.9), (crack(0.06), 0.33, 0.35), (shimmer(0.7, 1800, 10, 5), 0.3, 0.12),
            (osc(D3, 0.8, 'saw') * expdec(0.8, 0.25), 0.33, 0.05), (bell(A4, 1.0, decay=0.3), 0.34, 0.12))
    return reverb(a, 0.28, 1.8, 5000)

@snd('sum_big', 'cards', 'Invocation d’un monstre puissant', 'Monstre de niveau 7+ ou 2500 ATK et plus')
def _():
    r = riser(0.9, 150, 3500)
    a = mix((r, 0, 0.45), (boom(48, 2.2), 0.88, 1.0), (crack(0.1), 0.88, 0.5), (whoosh(1.2, 2500, 200, q=0.6), 0.9, 0.35),
            (chord_pad([D3, A3, D4, F4], 1.8, lp=2200, attack=0.02) * expdec(1.8, 0.6), 0.88, 0.18), (shimmer(1.2, 1500, 16, 6), 0.9, 0.1))
    return reverb(a, 0.35, 2.6, 4500)

@snd('card_gy', 'cards', 'Carte envoyée au Cimetière', 'Une carte part au Cimetière')
def _():
    a = mix((whoosh(0.3, 2500, 300, q=0.8), 0, 0.5), (thump(70, 0.3, 0.6), 0.25, 0.6), (osc(glide(D3, D2, 0.6), 0.6, 'saw') * expdec(0.6, 0.2), 0.25, 0.06), (paper(0.05, 2000), 0.25, 0.3))
    return reverb(filt(a, 'lp', 7000), 0.25, 1.6, 3500)

@snd('card_banish', 'cards', 'Carte bannie', 'Une carte est bannie (disparaît dans une autre dimension)')
def _():
    w = sweep_filter(noise(0.7, 'pink'), 'band', 600, 7000, q=0.6) * env(0.7, 0.05, 0.3, 0.4, 0.3, sus=0.05)
    tone_ = fm(D5, 1.5, 3, 0.8, np.linspace(1, 0, int(SR * 0.8))) * env(0.8, 0.02, 0.2, 0.5, 0.4, sus=0.18)
    a = mix((w, 0, 0.45), (tone_, 0.05, 0.18), (shimmer(0.7, 3000, 14, 8), 0.2, 0.12), (osc(glide(D5 * 2, D5 * 4, 0.5), 0.5) * env(0.5, 0.1, 0.3, 0, 0.1), 0.25, 0.06))
    return reverb(a, 0.4, 2.2, 7000)

@snd('card_destroy', 'cards', 'Carte détruite', 'Une carte est détruite par un effet')
def _():
    sh = sum(crack(0.05) * 0.6 for _ in range(1))
    a = mix((crack(0.12), 0, 0.8), (sh, 0.035, 0.5), (filt(noise(0.5), 'band', (1500, 6000)) * expdec(0.5, 0.09), 0.01, 0.35),
            (thump(80, 0.4), 0, 0.7), (bell(D5 * 1.41, 0.6, partials=(1, 2.3, 3.7, 5.9), decay=0.15), 0.01, 0.12))
    return reverb(a, 0.25, 1.4, 5000)

@snd('card_flip_up', 'cards', 'Carte retournée face visible', 'Une carte face cachée se révèle')
def _():
    return reverb(mix((paper(0.06, 2500), 0, 0.5), (whoosh(0.12, 1200, 5000, q=0.9), 0.02, 0.3), (click(0.004, 3000), 0.12, 0.35), (bell(A4 * 2, 0.4, decay=0.12), 0.12, 0.12)), 0.15, 0.6)

@snd('card_flip_down', 'cards', 'Carte retournée face cachée', 'Une carte repasse face cachée')
def _():
    return mix((paper(0.06, 2000), 0, 0.5), (whoosh(0.12, 4000, 900, q=0.9), 0.02, 0.3), (thump(130, 0.08), 0.12, 0.4))

@snd('card_activate', 'cards', 'Carte activée', 'Une carte s’active (son général, avant le son de Magie/Piège/effet)')
def _():
    a = mix((click(0.004, 3000), 0, 0.3), (osc(glide(D4, D5, 0.18), 0.18, 'saw') * env(0.18, 0.01, 0.17), 0, 0.08),
            (shimmer(0.4, 2200, 8, 9), 0.05, 0.15), (bell(D5, 0.6, decay=0.2), 0.12, 0.2))
    return reverb(a, 0.25, 1.2, 7000)

@snd('card_equip', 'cards', 'Carte équipée', 'Une carte s’équipe à un monstre')
def _():
    m = bell(A3 * 2, 0.6, partials=(1, 2.4, 4.1, 6.3), decay=0.2)
    return reverb(mix((click(0.006, 1500), 0, 0.5), (m, 0, 0.35), (click(0.005, 2500), 0.09, 0.4), (bell(D5, 0.5, decay=0.15), 0.1, 0.18)), 0.2, 1.0, 6000)

@snd('card_remove', 'cards', 'Carte retirée du terrain', 'Une carte quitte le terrain (renvoyée en main ou au Deck)')
def _():
    return reverb(mix((whoosh(0.3, 800, 4000, q=0.8), 0, 0.45), (osc(glide(D4, D5, 0.25), 0.25, 'tri') * env(0.25, 0.02, 0.23), 0.02, 0.12)), 0.2, 0.9, 6000)

@snd('card_shuffle', 'cards', 'Deck mélangé', 'Le Deck est mélangé')
def _():
    parts = [(paper(0.035, 2500 + (i % 3) * 400), 0.04 * i + (0.01 if i % 2 else 0), 0.5) for i in range(14)]
    return mix(*parts, (click(0.005, 1800), 0.6, 0.5), (thump(140, 0.08), 0.6, 0.3))

@snd('card_to_deck', 'cards', 'Carte ajoutée au Deck', 'Une carte retourne dans le Deck')
def _():
    return mix((card_slide(0.2, 2000), 0, 0.5), (click(0.005, 1800), 0.19, 0.45), (thump(150, 0.08), 0.19, 0.3))

@snd('card_reveal', 'cards', 'Carte révélée à l’adversaire', 'Une carte est montrée au centre de l’écran')
def _():
    a = mix((whoosh(0.25, 500, 5000, q=0.8), 0, 0.35), (bell(D5, 1.0, decay=0.3), 0.2, 0.25), (bell(A4, 1.0, decay=0.3), 0.2, 0.2), (shimmer(0.8, 2500, 10, 11), 0.2, 0.1))
    return reverb(a, 0.3, 1.6, 7000)

# ======================= COMBAT =======================
@snd('atk_declare', 'combat', 'Déclaration d’attaque', 'Un monstre déclare une attaque')
def _():
    b = osc(D2, 0.5, 'saw') + osc(D2 * 1.5, 0.5, 'saw') * 0.6
    a = mix((filt(b, 'lp', 900) * env(0.5, 0.01, 0.3, 0.3, 0.2, sus=0.0), 0, 0.35), (thump(70, 0.35), 0, 0.8), (crack(0.05), 0, 0.3), (whoosh(0.3, 200, 2000, q=0.7), 0.05, 0.3))
    return reverb(sat(a, 1.5), 0.25, 1.4, 4000)

@snd('atk_launch', 'combat', 'Départ de l’attaque', 'Le monstre s’élance vers sa cible')
def _():
    return reverb(mix((whoosh(0.35, 300, 5000, q=0.5), 0, 0.7), (osc(glide(120, 600, 0.3), 0.3, 'saw') * env(0.3, 0.05, 0.25), 0, 0.06)), 0.18, 0.8, 6000)

@snd('atk_energy', 'combat', 'Énergie d’attaque', 'Traînée d’énergie de l’attaque')
def _():
    f = fm(glide(400, 1200, 0.5), 1.5, 2.5, 0.5) if False else None
    tone_ = osc(glide(300, 1100, 0.45), 0.45, 'saw')
    a = mix((filt(tone_, 'lp', 2500) * env(0.45, 0.05, 0.4), 0, 0.12), (whoosh(0.45, 800, 6000, q=0.4), 0, 0.5), (shimmer(0.4, 2500, 8, 12), 0.1, 0.1))
    return reverb(a, 0.2, 1.0, 7000)

@snd('atk_clash', 'combat', 'Impact entre deux monstres', 'Les deux monstres se percutent')
def _():
    a = mix((crack(0.12), 0, 0.9), (boom(60, 1.0), 0, 0.9), (filt(noise(0.6, 'pink'), 'lp', 3000) * expdec(0.6, 0.12), 0, 0.5),
            (bell(D4 * 1.5, 0.8, partials=(1, 2.13, 3.4, 5.7), decay=0.2), 0, 0.18))
    return reverb(sat(a, 1.8), 0.3, 1.8, 4000)

@snd('atk_destroy', 'combat', 'Destruction au combat', 'Un monstre est détruit par le combat')
def _():
    sh = mix(*[(crack(0.06), 0.025 * i, 0.5 / (i + 1)) for i in range(5)])
    a = mix((sh, 0, 0.9), (thump(60, 0.6), 0, 0.8), (filt(noise(0.9, 'pink'), 'band', (400, 5000)) * expdec(0.9, 0.2), 0.02, 0.4), (whoosh(0.6, 2000, 200, q=0.6), 0.1, 0.3))
    return reverb(a, 0.3, 2.0, 4500)

@snd('atk_direct', 'combat', 'Attaque directe', 'Le monstre frappe directement les points de vie')
def _():
    a = mix((whoosh(0.4, 300, 6000, q=0.5), 0, 0.5), (boom(50, 1.6), 0.36, 1.0), (crack(0.1), 0.36, 0.6), (filt(noise(0.8, 'brown'), 'lp', 400) * expdec(0.8, 0.3), 0.36, 0.5))
    return reverb(sat(a, 1.6), 0.3, 2.2, 3500)

@snd('dmg_small', 'combat', 'Dégâts reçus', 'Perte de points de vie (moins de 2000)')
def _():
    return reverb(mix((thump(85, 0.3), 0, 0.8), (osc(glide(D3, 110, 0.35), 0.35, 'saw') * expdec(0.35, 0.12), 0, 0.12), (click(0.006, 1500), 0, 0.4)), 0.2, 1.0, 4000)

@snd('dmg_big', 'combat', 'Dégâts importants', 'Grosse perte de points de vie (2000 ou plus)')
def _():
    a = mix((boom(45, 1.8), 0, 1.0), (crack(0.14), 0, 0.6), (osc(glide(D3, 55, 1.0), 1.0, 'saw') * expdec(1.0, 0.35), 0, 0.15), (filt(noise(1.0, 'brown'), 'lp', 300) * expdec(1.0, 0.4), 0, 0.6))
    return reverb(sat(a, 2.0), 0.3, 2.4, 3000)

@snd('lp_down', 'combat', 'Points de vie qui baissent', 'Le compteur de PV défile vers le bas')
def _():
    parts = [(osc(1200 - i * 45, 0.03, 'tri') * expdec(0.03, 0.01), i * 0.045, 0.25) for i in range(14)]
    return mix(*parts)

@snd('lp_up', 'combat', 'Points de vie gagnés', 'Le joueur regagne des PV')
def _():
    parts = [(bell(D5 * 2 ** (k / 12), 0.4, decay=0.1), i * 0.07, 0.18) for i, k in enumerate([0, 3, 7, 12])]
    return reverb(mix(*parts, (shimmer(0.5, 3000, 8, 13), 0.1, 0.08)), 0.3, 1.4, 7000)

@snd('destroy_epic', 'combat', 'Destruction spectaculaire', 'Destruction d’un monstre très puissant')
def _():
    sh = mix(*[(crack(0.08), 0.03 * i, 0.6 / (i + 1) ** 0.6) for i in range(8)])
    a = mix((riser(0.5, 200, 2500), 0, 0.3), (sh, 0.48, 0.9), (boom(40, 2.4), 0.48, 1.0), (filt(noise(1.6, 'pink'), 'band', (200, 4000)) * expdec(1.6, 0.4), 0.5, 0.5),
            (chord_pad([D3, 155.6, A3], 1.8, lp=1500, attack=0.01) * expdec(1.8, 0.6), 0.5, 0.15))
    return reverb(sat(a, 1.6), 0.38, 3.0, 3500)

@snd('atk_effect', 'combat', 'Effet activé pendant une attaque', 'Un effet est activé pendant le combat')
def _():
    a = mix((osc(glide(D5, D4, 0.15), 0.15, 'saw') * expdec(0.15, 0.05), 0, 0.1), (crack(0.04), 0, 0.3), (shimmer(0.5, 2000, 10, 14), 0, 0.15), (bell(D5, 0.6, decay=0.2), 0.02, 0.2))
    return reverb(a, 0.3, 1.2, 6000)

@snd('atk_negate', 'combat', 'Attaque annulée', 'Une attaque est stoppée')
def _():
    a = mix((thump(150, 0.2), 0, 0.6), (filt(noise(0.4), 'band', (800, 3000)) * expdec(0.4, 0.06), 0, 0.4), (osc(glide(D4, D3, 0.4), 0.4, 'square') * expdec(0.4, 0.15), 0, 0.08),
            (bell(F4 * 2, 0.6, partials=(1, 2.6, 4.2), decay=0.2), 0, 0.2))
    return reverb(a, 0.25, 1.2, 5000)

@snd('battle_end', 'combat', 'Fin de la phase de combat', 'La Battle Phase se termine')
def _():
    a = mix((whoosh(0.6, 3000, 300, q=0.6), 0, 0.3), (chord_pad([D3, A3, D4], 1.2, lp=1200, attack=0.05) * expdec(1.2, 0.4), 0.05, 0.15), (thump(80, 0.3), 0.05, 0.3))
    return reverb(a, 0.3, 1.8, 4000)

# ======================= EFFETS MAGIQUES ET INVOCATIONS =======================
@snd('act_spell', 'magic', 'Activation d’une Magie', 'Une carte Magie est activée')
def _():
    a = mix((riser(0.25, 600, 4000), 0, 0.25), (shimmer(0.9, 2000, 18, 15, 2.6), 0.2, 0.2), (bell(D5, 1.2, decay=0.4), 0.22, 0.22), (bell(A4 * 2, 1.2, decay=0.35), 0.28, 0.15),
            (chord_pad([D4, F4, A4], 1.0, lp=3500, attack=0.02) * expdec(1.0, 0.35), 0.22, 0.06))
    return reverb(a, 0.35, 2.0, 8000)

@snd('act_trap', 'magic', 'Activation d’un Piège', 'Une carte Piège se déclenche')
def _():
    snap_ = mix((crack(0.05), 0, 0.8), (thump(110, 0.2), 0, 0.6))
    a = mix((snap_, 0, 1.0), (bell(D4 * 1.06, 1.0, partials=(1, 2.2, 3.5, 5.1), decay=0.3), 0, 0.2), (bell(D4 * 1.5, 1.0, partials=(1, 2.2, 3.5), decay=0.25), 0.02, 0.12),
            (filt(osc(D2, 1.0, 'saw') + osc(D2 * 1.06, 1.0, 'saw'), 'lp', 600) * expdec(1.0, 0.35), 0, 0.25))
    return reverb(sat(a, 1.4), 0.3, 1.6, 4500)

@snd('act_effect', 'magic', 'Déclenchement d’un effet de monstre', 'Un monstre active son effet')
def _():
    a = mix((whoosh(0.3, 400, 3000, q=0.7), 0, 0.3), (fm(D4, 2.0, 2.5, 0.8, np.linspace(1, 0.2, int(SR * 0.8))) * env(0.8, 0.02, 0.3, 0.5, 0.45, sus=0.03), 0.1, 0.15),
            (shimmer(0.6, 1600, 10, 16), 0.15, 0.12), (thump(100, 0.2), 0.12, 0.35))
    return reverb(a, 0.3, 1.6, 6000)

@snd('chain_link', 'magic', 'Chaîne : nouveau maillon', 'Un maillon s’ajoute à la chaîne')
def _():
    m = bell(A3 * 2, 0.9, partials=(1, 2.32, 4.25, 6.8), decay=0.25)
    a = mix((click(0.006, 1200), 0, 0.6), (m, 0, 0.35), (click(0.005, 2000), 0.07, 0.5), (bell(A3 * 2 * 1.5, 0.7, partials=(1, 2.32, 4.25), decay=0.2), 0.07, 0.2))
    return reverb(a, 0.25, 1.3, 5000)

@snd('chain_resolve', 'magic', 'Résolution d’un maillon', 'Un maillon de la chaîne se résout')
def _():
    a = mix((whoosh(0.3, 3000, 600, q=0.8), 0, 0.3), (bell(D5, 0.8, decay=0.25), 0.05, 0.25), (bell(F4 * 2, 0.8, decay=0.25), 0.1, 0.18), (thump(120, 0.15), 0.05, 0.3))
    return reverb(a, 0.3, 1.4, 6500)

@snd('negate', 'magic', 'Effet annulé', 'Une activation ou un effet est annulé')
def _():
    a = mix((crack(0.08), 0, 0.6), (osc(glide(D5, D3, 0.5), 0.5, 'saw') * expdec(0.5, 0.18), 0, 0.12), (filt(noise(0.5), 'band', (400, 2500)) * expdec(0.5, 0.12), 0, 0.4),
            (bell(D4 * 1.41, 0.9, partials=(1, 2.1, 3.3, 4.9), decay=0.3), 0.02, 0.2), (thump(70, 0.4), 0, 0.5))
    return reverb(sat(a, 1.5), 0.3, 1.8, 4000)

def summon_base(color_chord, rise=0.8, lp=2500, boom_f=50):
    return mix((riser(rise, 150, 3000), 0, 0.4), (boom(boom_f, 2.0), rise, 0.9), (crack(0.08), rise, 0.4),
               (chord_pad(color_chord, 2.0, lp=lp, attack=0.01) * expdec(2.0, 0.7), rise, 0.2))

@snd('sum_fusion', 'summons', 'Invocation Fusion', 'Deux énergies se mélangent en tourbillon puis fusionnent')
def _():
    swirl = sweep_filter(noise(1.0, 'pink'), 'band', 300, 3000, q=0.4) * (0.6 + 0.4 * np.sin(2 * np.pi * np.linspace(2, 14, int(SR)) * t(1.0))) * np.linspace(0.2, 1, int(SR))
    a = mix((swirl, 0, 0.45), (osc(glide(D3, D4, 1.0), 1.0, 'saw') * np.linspace(0, 1, int(SR)) ** 2, 0, 0.05), (osc(glide(A3, A3 * 2, 1.0), 1.0, 'saw') * np.linspace(0, 1, int(SR)) ** 2, 0, 0.04),
            (summon_base([D3, F3, A3, 207.7], 0.01, 1800, 52), 0.98, 1.0), (shimmer(1.2, 1200, 14, 21, 3), 1.0, 0.1))
    return reverb(sat(a, 1.4), 0.38, 3.0, 4500)

@snd('sum_synchro', 'summons', 'Invocation Synchro', 'Anneaux d’étoiles lumineux qui s’alignent')
def _():
    rings = mix(*[(bell(D5 * 2 ** (k / 12), 0.6, decay=0.15), 0.09 * i, 0.16) for i, k in enumerate([0, 5, 7, 12, 17, 19, 24])])
    a = mix((rings, 0, 1.0), (whoosh(0.8, 600, 9000, q=0.5, shape=np.linspace(0, 1, int(SR * 0.8)) ** 2), 0, 0.3),
            (summon_base([D4, A4, D5, 659.3], 0.01, 5000, 60), 0.8, 0.9), (shimmer(1.5, 3000, 24, 22, 2.5), 0.8, 0.14))
    return reverb(a, 0.4, 3.0, 9000)

@snd('sum_xyz', 'summons', 'Invocation Xyz', 'Les matériaux plongent dans un vortex galactique sombre')
def _():
    vortex = sweep_filter(noise(1.1, 'brown') * 3, 'lp', 3000, 150) * np.linspace(0.3, 1, int(SR * 1.1))
    drone = fm(D2, 1.5, 4, 1.1, np.linspace(0.5, 3, int(SR * 1.1))) * np.linspace(0.2, 1, int(SR * 1.1))
    a = mix((vortex, 0, 0.5), (filt(drone, 'lp', 1200), 0, 0.25), (summon_base([D2 * 2, 155.6, A3, D4], 0.01, 1500, 42), 1.08, 1.0), (bell(D5 * 0.94, 1.5, decay=0.5), 1.1, 0.12))
    return reverb(sat(a, 1.5), 0.42, 3.2, 3500)

@snd('sum_link', 'summons', 'Invocation Lien', 'Les flèches Lien s’allument une à une, circuit numérique')
def _():
    blips = mix(*[(osc(glide(1800 + 300 * i, 2600 + 300 * i, 0.06), 0.06, 'square') * expdec(0.06, 0.02), 0.08 * i, 0.08) for i in range(6)])
    a = mix((blips, 0, 1.0), (whoosh(0.5, 1000, 8000, q=0.5, shape=np.linspace(0, 1, int(SR * 0.5)) ** 2), 0.15, 0.3), (summon_base([D3, A3, D4, 329.6], 0.01, 3500, 55), 0.62, 0.9),
            (filt(osc(D2 * 2, 1.4, 'square') * expdec(1.4, 0.4), 'lp', 900), 0.62, 0.12))
    return reverb(a, 0.35, 2.4, 7000)

@snd('sum_ritual', 'summons', 'Invocation Rituelle', 'Chœur sacré et cloche cérémonielle')
def _():
    choir = np.zeros(int(SR * 1.8))
    for f in (D3, A3, D4, F4):
        for v in (-0.004, 0.004):
            x = osc(f * (1 + v), 1.8, 'saw') * (1 + 0.004 * np.sin(2 * np.pi * 5 * t(1.8)))
            choir += filt(filt(x, 'band', (500, 1200)), 'lp', 2500)
    choir *= env(1.8, 0.6, 0.2, 0.8, 0.8, sus=0.2)
    a = mix((choir, 0, 0.12), (bell(D3, 3.0, partials=(1, 2.0, 2.4, 3.0, 4.5), decay=1.2), 0.65, 0.45), (boom(48, 2.0), 0.65, 0.7), (shimmer(1.5, 1500, 10, 23), 0.7, 0.08))
    return reverb(a, 0.45, 3.5, 4000)

@snd('monster_appear', 'summons', 'Apparition d’un monstre', 'Un monstre revient sur le terrain (depuis le Cimetière ou les bannis)')
def _():
    a = mix((whoosh(0.4, 200, 2500, q=0.6), 0, 0.4), (thump(80, 0.4), 0.35, 0.8), (filt(noise(0.6, 'pink'), 'lp', 1500) * expdec(0.6, 0.15), 0.35, 0.4), (bell(D4, 1.0, decay=0.3), 0.36, 0.15))
    return reverb(a, 0.3, 1.8, 4500)

@snd('mass_destroy', 'summons', 'Destruction de masse', 'Plusieurs cartes détruites d’un coup')
def _():
    shards = mix(*[(crack(0.08), 0.06 * i + 0.02 * (i % 2), 0.7) for i in range(10)])
    a = mix((riser(0.6, 150, 4000), 0, 0.4), (boom(38, 2.8), 0.58, 1.0), (shards, 0.58, 0.8), (filt(noise(2.0, 'pink'), 'lp', 2500) * expdec(2.0, 0.6), 0.6, 0.6))
    return reverb(sat(a, 1.8), 0.4, 3.2, 3000)

# ======================= IDENTITÉ / TRANSITIONS =======================
@snd('logo', 'brand', 'Signature VERSUS (logo)', 'Au lancement, quand le logo apparaît')
def _():
    a = mix((boom(46, 2.0), 0, 0.9), (crack(0.06), 0, 0.3), (chord_pad([D2 * 2, A3, D4], 2.2, lp=1400, attack=0.05) * expdec(2.2, 0.8), 0, 0.22),
            (bell(D5, 2.2, partials=(1, 2.0, 3.01, 4.2), decay=0.8), 0.15, 0.2), (bell(A4, 2.2, partials=(1, 2.0, 3.01), decay=0.7), 0.3, 0.14), (shimmer(1.5, 2400, 10, 31), 0.2, 0.06))
    return reverb(a, 0.4, 3.0, 5000)

@snd('logo_whoosh', 'brand', 'Le logo recule (transition)', 'Le logo s’éloigne et laisse place à l’écran suivant')
def _():
    d = 1.1; suck = sweep_filter(noise(d, 'pink'), 'band', 5000, 250, q=0.6) * env(d, 0.6, 0.2, 0.3, 0.3, sus=0.0)
    a = mix((suck, 0, 0.55), (osc(glide(D4, D2, d), d, 'saw') * env(d, 0.5, 0.3, 0.2, 0.3), 0, 0.05), (bell(D4, 1.4, decay=0.6), 0.85, 0.15))
    return reverb(a, 0.45, 2.8, 4000)

@snd('loading', 'brand', 'Chargement', 'Pendant un chargement important (une seule fois, pas de boucle)')
def _():
    a = mix(*[(bell(D5 * 2 ** (k / 12), 0.8, decay=0.25), 0.22 * i, 0.12) for i, k in enumerate([0, 7, 3, 10])], (chord_pad([D3, A3], 1.4, lp=900, attack=0.4) * 0.5, 0, 0.12))
    return reverb(a, 0.4, 2.0, 6000)

@snd('transition', 'brand', 'Transition entre écrans', 'Changement d’écran important')
def _():
    return reverb(mix((whoosh(0.35, 600, 3500, q=0.7), 0, 0.35), (osc(glide(D4, A4, 0.3), 0.3, 'tri') * env(0.3, 0.1, 0.2), 0, 0.05)), 0.25, 1.2, 6000)

@snd('duel_start', 'brand', 'Début du duel', 'Animation VS : l’affrontement commence')
def _():
    hits = mix((boom(50, 1.4), 0, 0.8), (crack(0.08), 0, 0.5), (boom(45, 2.0), 0.55, 1.0), (crack(0.1), 0.55, 0.6))
    a = mix((riser(0.9, 120, 3500), 0, 0.35), (hits, 0.85, 1.0), (chord_pad([D3, A3, D4, F4], 2.4, lp=2400, attack=0.02) * expdec(2.4, 0.9), 1.4, 0.2),
            (whoosh(1.0, 3000, 200, q=0.6), 1.4, 0.3), (bell(D5, 2.0, decay=0.7), 1.42, 0.15))
    return reverb(sat(a, 1.5), 0.35, 3.0, 4500)

def fanfare(notes, d=3.2, dark=False):
    out = []
    for i, (f, st, dur) in enumerate(notes):
        tone_ = filt(osc(f, dur, 'saw') + osc(f * 1.003, dur, 'saw'), 'lp', 2500 if not dark else 1200) * env(dur, 0.03, 0.2, 0.6, dur * 0.5, sus=max(0, dur * 0.3))
        out.append((tone_, st, 0.12))
    return mix(*out)

@snd('victory', 'victory-defeat', 'Victoire', 'Fin de duel gagné')
def _():
    melody = fanfare([(D4, 0, 0.35), (A4, 0.18, 0.35), (D5, 0.36, 1.6), (F4 * 2, 0.36, 1.6), (A4 * 2, 0.36, 1.6)])
    a = mix((boom(48, 2.2), 0.34, 0.8), (melody, 0, 1.0), (chord_pad([D3, A3, D4, F4 * 1.0, A4], 3.0, lp=3500, attack=0.05) * expdec(3.0, 1.2), 0.34, 0.2),
            (shimmer(2.0, 2200, 24, 41, 2.5), 0.4, 0.12), (bell(D5 * 2, 2.5, decay=0.9), 0.36, 0.15))
    return reverb(a, 0.4, 3.2, 6000)

@snd('defeat', 'victory-defeat', 'Défaite', 'Fin de duel perdu')
def _():
    melody = fanfare([(A3, 0, 0.6), (F3, 0.5, 0.6), (D3, 1.0, 2.2), (A2 * 2 * 0.944, 1.0, 2.2)], dark=True)
    a = mix((melody, 0, 1.0), (boom(40, 2.6), 1.0, 0.7), (chord_pad([D2 * 2, F3, 155.6 * 1.0], 3.0, lp=900, attack=0.3) * expdec(3.0, 1.4), 0.9, 0.22), (bell(D3, 3.0, decay=1.2), 1.0, 0.15))
    return reverb(a, 0.45, 3.5, 3000)

@snd('draw_game', 'victory-defeat', 'Égalité', 'Fin de duel à égalité')
def _():
    a = mix((bell(D4, 2.0, decay=0.7), 0, 0.3), (bell(A4 * 0.944 * 1.06, 2.0, decay=0.7), 0.3, 0.25), (bell(D4 * 1.414, 2.0, decay=0.7), 0.6, 0.25),
            (chord_pad([D3, 207.7], 2.4, lp=1200, attack=0.4) * expdec(2.4, 1.0), 0.2, 0.18), (shimmer(1.5, 1500, 10, 51), 0.6, 0.06))
    return reverb(a, 0.45, 3.0, 5000)

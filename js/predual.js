// Avant le duel : écran VS, pile ou face, dé (scenes/vs.html). Quand la 3D n'est pas possible, chaque appel dit non et l'écran d'avant prend le relais.
import { S } from './core.js';
import { avatar } from './ui.js';
import { open, can3d } from './scene.js';
import { sound } from './fx.js';

const wins = () => (S.data.matches || []).filter(m => m.result === 'W').length;
const coverOf = name => { const D = (S.data.decks || []).filter(d => !d.archived), d = D.find(x => x.name === name) || D.find(x => x.id === S.data.profile.favDeck) || D[0]; return d?.cover || 0; };
// un joueur tel que l'écran VS l'attend. s = -1 : mon camp (or), 1 : en face (argent)
export const meP = (deck, title = '') => ({ n: S.data.profile.pseudo || 'Toi', t: title, d: deck || '', w: wins(), card: coverOf(deck), av: avatar(null, 120), s: -1 });
export const himP = (p, s, { av, title = '' } = {}) => ({ n: p.pseudo, t: title, d: p.deck || '', w: Number.isFinite(p.avatar?.w) ? p.avatar.w : null, card: +p.avatar?.fav || 0, av, s });
export const aiP = (n, deck, s, card = 0) => ({ n, t: '', d: deck || '', w: null, card, av: '<span class="medal" style="background:radial-gradient(circle at 35% 30%,#f6c3c8,#a3323f 50%,#4a0f16)">IA</span>', s });
export const can = () => can3d('vs');
// ouvre l'écran ; done se termine quand il est refermé (ou s'il échoue)
export function pre(data, on = {}) {
  let end; const done = new Promise(r => end = r), Q = () => x.win()?.Q; let up = false, over = false; const wait = [];
  const stop = () => { if (over) return; over = true; x.close(true); end(); };
  const x = open('vs', data, { ...on, ready: () => { up = true; wait.splice(0).forEach(f => f()); }, fini: stop, gone: () => { over = true; end(); }, fail: () => { over = true; end(); on.fail?.(); } }, { cls: 'top' });
  const call = (f, ...a) => { if (over) return; const g = () => { try { Q()?.[f](...a); } catch (e) { stop(); } }; up ? g() : wait.push(g); };
  return { done, stop, who: o => call('who', o), votes: v => call('votesNow', v), begin: k => { call('begin', k); setTimeout(stop, 14000); return done; } };
}
// écran VS seul
export const vs = (players, label) => can() ? new Promise(r => { const p = pre({ mode: 'vs', duo: players.length > 2, players, label }, { fail: r }); setTimeout(p.stop, 20000); p.done.then(r); }) : null;
// boutons « pile ou face » et « dé » des duels en points de vie ; rend faux si la 3D n'est pas possible
export function toss() { if (!can()) return false; const r = Math.random() < .5; const p = pre({ mode: 'coin', face: r }, { fail: () => sound('coin') }); setTimeout(p.stop, 15000); return true; }
export function die() { if (!can()) return false; const p = pre({ mode: 'die', n: 1 + Math.floor(Math.random() * 6) }); setTimeout(p.stop, 15000); return true; }

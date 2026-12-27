// Quelle phrase française correspond à l'effet que le moteur propose ?
// Le numéro de texte du moteur ne suit pas toujours l'ordre des phrases : on compare avec ce que le script de l'effet déclare
// (libellé, commentaire, catégories, zone). Sans certitude on renvoie '' : mieux vaut ne rien surligner que surligner le mauvais effet.

// Phrases d'effet du texte français d'une carte, dans l'ordre (les restrictions « Vous ne pouvez… » sont mises de côté)
export function fxParts(desc) {
  if (!desc) return [];
  return String(desc).split(/\n+/).flatMap(l => l.split(/(?<=[.!])(?<!\b(?:max|min)\.)\s+(?=[A-ZÀ-ÝÉ●«"(])/)).map(x => x.trim())
    .filter(x => x && !/^(Vous ne pouvez (utiliser|activer|Invoquer)|Ne peut |Doit |Vous ne pouvez contrôler)/i.test(x) && /[:;]|vous pouvez/i.test(x));
}

// [ce que dit le moteur, ce que dit la carte en français]
const TAGS = [
  [/(?<!cannot )(?<!cannot be )special.?summon|\bspsummon/i, /Invoque\S* Spécialement|Invocation Spéciale|Invoque\S* par (Fusion|Synchro|Xyz|Lien)/i],
  [/fusion.?summon/i, /Invoque\S* par Fusion/i], [/synchro.?summon/i, /Invoque\S* par Synchro/i], [/xyz.?summon/i, /Invoque\S* par Xyz/i], [/link.?summon/i, /Invoque\S* par Lien/i], [/ritual.?summon/i, /Invoque\S* (Rituellement|par Rituel)/i],
  [/(?<!special )normal.?summon|CATEGORY_SUMMON/i, /Invoque\S* Normalement|Invocations?\/Poses? Normale/i],
  [/\badd\b.*hand|\bsearch|salvage|recover a|TOHAND|return.*hand/i, /(ajout|renvoy|retourn|remett)[^.]*\bmain\b/i],
  [/\bdraw\b/i, /pioch/i], [/destroy/i, /détrui/i], [/negat|DISABLE/i, /annul/i], [/banish|CATEGORY_REMOVE/i, /banni/i],
  [/send.*(gy|graveyard)|TOGRAVE|\bmill\b/i, /envoy[^.]*Cimetière/i], [/(shuffle|return|place).*deck|TODECK/i, /(mélang|remett|renvoy|retourn|plac)[^.]*Deck/i],
  [/\bset\b (?!of)|CATEGORY_SET\b/i, /\bPose[zr]/], [/\batk\b|ATKCHANGE/i, /\bATK\b/], [/\bdef\b|DEFCHANGE/i, /\bDEF\b/], [/level|LVCHANGE/i, /Niveau/i],
  [/(inflict|take|no|0).*damage|CATEGORY_DAMAGE/i, /dommages?/i], [/(gain|recover).*lp|CATEGORY_RECOVER/i, /gagn[^.]*LP/i],
  [/position/i, /Position/], [/control of|CATEGORY_CONTROL/i, /contrôle (du|de|d')/i], [/equip/i, /équip/i], [/token/i, /Jeton/i], [/counter\b/i, /Compteur/i], [/\battach/i, /attach|détach/i], [/\battack/i, /attaque/i],
  [/extra deck/i, /Extra Deck/i], [/(from|in) (your|the) deck|CATEGORY_SEARCH/i, /depuis votre Deck/i], [/(from|in) .*(gy|graveyard)/i, /Cimetière/i], [/this card|itself|\bself\b/i, /cette carte/i],
  [/opponent/i, /adversaire/i], [/co-linked/i, /co-lié/i], [/tuner/i, /Syntoniseur/i], [/\btraps?\b/i, /Piège/i], [/\bspells?\b/i, /Magie/i], [/\bxyz\b/i, /Xyz/i], [/tribut/i, /Sacrifi/i], [/end phase/i, /End Phase/i], [/quick/i, /Effet Rapide/i]
];
const CHOICE = /select (an )?effect|1 of (these|the following)|apply effects/i; // le script ouvre un choix : aucune phrase seule ne décrit l'effet
const inGY = s => /cette carte[^:;]*(dans|depuis) votre Cimetière|(la|cette carte) bannir|bannir cette carte|depuis votre Cimetière/i.test(s.split(';')[0]);
const inHand = s => /cette carte[^;]*(dans|depuis) votre main|(défaussez|défausser) cette carte|envoyer cette carte depuis votre main/i.test(s);
function score(part, h) {
  const eff = part.slice(Math.max(part.lastIndexOf(':'), part.lastIndexOf(';')) + 1); let n = 0; // ce que fait l'effet compte plus que sa condition ou son coût
  for (const [en, fr] of TAGS) if (en.test(h.text)) n += fr.test(eff) ? 2 : fr.test(part) ? 1 : -1;
  if (h.range === 'GRAVE') n += inGY(part) ? 2 : -2; else if (h.range === 'HAND') n += inHand(part) ? 2 : -1; else if (h.range && inGY(part) && !inHand(part)) n -= 1;
  return n;
}
// hints : ce que le moteur sait de cet effet (voir fxHints dans engine.js) ; i : numéro du texte
export function matchFx(desc, hints, i) {
  const parts = fxParts(desc); let found = null;
  if (hints.length === 1 && hints[0].only) return /ACTIVATE/.test(hints[0].type) ? String(desc || '').trim() : parts.length === 1 ? parts[0] : ''; // un seul effet sur la carte : c'est forcément lui
  for (const h of hints) {
    const sc = parts.map(p => score(p, h)), top = Math.max(...sc), best = sc.flatMap((x, k) => x === top ? [k] : []);
    if (!parts.length || top < 2 || CHOICE.test(h.text)) return '';
    const k = best.length === 1 ? best[0] : -1;
    if (k < 0 || (found != null && found !== k)) return ''; // deux phrases possibles : on ne tranche pas
    if (k !== (i || 0) && sc[i || 0] != null && top - sc[i || 0] < 2) return '';
    if (i == null && /^●/.test(parts[k])) return ''; // une option de l'effet, pas l'effet
    found = k;
  }
  return found == null ? '' : parts[found];
}
// Effet déclenché : le moteur ne donne pas son numéro, mais la carte est à un endroit précis (loc) et chaque effet déclare son événement et sa zone
const ZONE = { 2: /HAND/, 4: /MZONE|ONFIELD/, 8: /SZONE|FZONE|PZONE|ONFIELD/, 16: /GRAVE/, 32: /REMOVED/ };
const EVT = [[/TO_GRAVE/, 16], [/SUMMON_SUCCESS|EVENT_FLIP/, 4], [/TO_HAND/, 2], [/EVENT_REMOVE/, 32]];
const trigHere = (h, loc) => /TRIGGER/.test(h.type) && (h.zones ? ZONE[loc]?.test(h.zones) : !/SINGLE/.test(h.type) || !h.evt.length || h.evt.some(e => (EVT.find(([re]) => re.test(e)) || [0, loc])[1] === loc)); // un effet copié peut avoir plusieurs événements
// Effets d'un script qui portent le numéro de texte i (null : effets sans texte) ; avec loc : effets déclenchés possibles à cet endroit
export function hintsOf(lua, i, label = '', loc = 0) {
  const out = []; let all = 0; const bl = String(lua || '').split(/(?=Effect\.CreateEffect\()/);
  for (let b = 1; b < bl.length; b++) {
    const s = bl[b].split(/\nfunction /)[0]; const ty = (s.match(/SetType\(([^)]*)\)/) || [])[1] || '';
    if (!/ACTIVATE|IGNITION|QUICK|TRIGGER/.test(ty)) continue; all++;
    const d = s.match(/SetDescription\(\s*(?:aux\.Stringid\(\s*(?:id|\d+)\s*,\s*(\d+)\s*\)|[^)]*)\s*\)/); if (i == null ? d : !d || d[1] == null || +d[1] !== i) { if (!loc) continue; }
    const com = (bl[b - 1].match(/--([^\n]*)\n[^\n]*$/) || [])[1] || ''; const cat = (s.match(/SetCategory\(([^)]*)\)/) || [])[1] || '';
    out.push({ text: [label, com, cat].join(' \n '), range: (s.match(/SetRange\(LOCATION_(\w+)\)/) || [])[1] || '', type: ty, zones: (s.match(/SetRange\(([^)]*)\)/) || [])[1] || '', evt: [...s.matchAll(/SetCode\(([^)]*)\)/g)].map(x => x[1]) });
  }
  if (all === 1 && out.length === 1 && !/CreateSummonEff|Ritual\.(Create|Add)|AddProcedure/.test(lua)) out[0].only = true;
  if (loc) return out.filter(h => trigHere(h, loc));
  return out.length || !label ? out : [{ text: label, range: '' }];
}

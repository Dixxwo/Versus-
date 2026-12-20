// Worker Versus : fichiers de l'appli + relais en cache vers YGOPRODeck (API et images)
const API = 'https://db.ygoprodeck.com/api/v7/';
const IMG = 'https://images.ygoprodeck.com/images/';
const UA = { 'user-agent': 'Versus-PWA (perso)' };
// Français trouvé sur Yugipedia : mis de côté puis enregistré dans la base Supabase après la réponse
const SB_FN = 'https://pmnqqkbhlufwjnzimrfm.supabase.co/functions/v1/sync-cards?mode=savefr&token=';
const SAVE = [];
async function saveFr(env) {
  const rows = SAVE.splice(0, SAVE.length); if (!rows.length || !env.SAVEFR_TOKEN) return;
  for (let i = 0; i < rows.length; i += 50) {
    try { await fetch(SB_FN + encodeURIComponent(env.SAVEFR_TOKEN), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(rows.slice(i, i + 50)) }); } catch (e) {}
  }
}

async function cached(req, ctx, key, ttl, fetcher) {
  const cache = caches.default; const ck = new Request(new URL(key, req.url).toString());
  let r = await cache.match(ck); if (r) return r;
  r = await fetcher(); if (!r.ok && r.status !== 400) return r;
  const own = Number(((r.headers.get('cache-control') || '').match(/max-age=(\d+)/) || [])[1]); if (own && own < ttl) ttl = own;
  r = new Response(r.body, r); r.headers.set('cache-control', ('public, max-age=' + (ttl)));
  ctx.waitUntil(cache.put(ck, r.clone())); return r;
}
const json = (o, s = 200, ttl = 3600) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': ('public, max-age=' + (ttl)) } });
async function ygo(q) { const r = await fetch(API + q, { headers: UA, cf: { cacheTtl: 86400, cacheEverything: true } }); if (r.status === 400) return { data: [] }; if (!r.ok) throw new Error('ygo ' + r.status); return r.json(); }

// Cartes sans texte français sur YGOPRODeck : d'abord la base Versus (Supabase), puis Yugipedia pour ce qui manque encore
const SB = 'https://pmnqqkbhlufwjnzimrfm.supabase.co/rest/v1/card_texts?select=card_id,name,descr&lang=eq.fr&card_id=in.(';
const SB_KEY = 'sb_publishable_XbA2UvmSofTMCCP0V140NA_9vREjc2O';
async function frDb(cards) {
  const need = cards.filter(c => c && c.untr); if (!need.length) return;
  for (let i = 0; i < need.length; i += 100) {
    const part = need.slice(i, i + 100);
    try {
      const r = await fetch(SB + part.map(c => Number(c.id)).join(',') + ')', { headers: { apikey: SB_KEY, accept: 'application/json' } });
      if (!r.ok) continue; const rows = await r.json(); const by = new Map(rows.map(x => [Number(x.card_id), x]));
      part.forEach(c => { const x = by.get(Number(c.id)); if (x && x.name) { c.name = x.name; if (x.descr) c.desc = x.descr; c.untr = false; } });
    } catch (e) {}
  }
}
const clean = t => String(t || '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/<br\s*\/?>/gi, '\n').replace(/'{2,3}/g, '').replace(/<[^>]+>/g, '').trim();
async function frYugi(cards) {
  await frDb(cards);
  const all = cards.filter(c => c && c.untr);
  for (let i = 0; i < all.length && i < 120; i += 40) await frYugiPart(all.slice(i, i + 40));
  return cards;
}
async function frYugiPart(need) {
  if (!need.length) return;
  const q = '[[Password::' + need.map(c => String(c.id).padStart(8, '0')).join('||') + ']]|?Password|?French name|?French lore|limit=50';
  try {
    const r = await fetch('https://yugipedia.com/api.php?action=ask&format=json&query=' + encodeURIComponent(q), { headers: UA, cf: { cacheTtlByStatus: { '200-299': 604800, '300-599': 0 }, cacheEverything: true } });
    if (!r.ok) return; const j = await r.json(); const res = (j.query && j.query.results) || {}; const by = new Map();
    Object.values(res).forEach(x => { const pr = x.printouts || {}; (pr.Password || []).forEach(pw => by.set(Number(pw), pr)); });
    need.forEach(c => { const pr = by.get(Number(c.id)); if (!pr) return; const n = (pr['French name'] || [])[0], l = (pr['French lore'] || [])[0];
      if (n) { c.name = clean(n); c.untr = false; } if (l) c.desc = clean(l);
      if (n) SAVE.push({ id: Number(c.id), name: c.name, descr: l ? c.desc : null }); });
  } catch (e) {}
}
// Réponse où des cartes restent en anglais (Yugipedia muet, carte pas encore sortie) : gardée 10 min seulement, pour réessayer vite
const ttlFor = list => list.some(c => c && c.untr) ? 600 : 86400;
// Traductions françaises d'une liste d'ids. YGOPRODeck refuse tout le lot (400) si une seule carte n'a pas de français :
// on coupe alors le lot en deux jusqu'à isoler les cartes sans traduction
async function frIds(ids) {
  const out = new Map(); if (!ids.length) return out;
  const go = async part => {
    const r = await ygo('cardinfo.php?id=' + part.join(',') + '&language=fr').catch(() => ({ data: [] }));
    if ((r.data || []).length) { r.data.forEach(c => out.set(c.id, c)); return; }
    if (part.length > 1) { const h = Math.ceil(part.length / 2); await go(part.slice(0, h)); await go(part.slice(h)); }
  };
  for (let i = 0; i < ids.length; i += 50) await go(ids.slice(i, i + 50));
  return out;
}
async function search(url) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
  if (q.length < 2) return json({ data: [] });
  const byId = await lookup(q);
  // aucun nom ne contient tous les mots cherchés : on demande le nom français officiel à Yugipedia
  const sig = q.toLowerCase().split(/[\s'’,.:!?-]+/).filter(w => w.length >= 4);
  if (sig.length && ![...byId.values()].some(c => sig.every(w => (c.name || '').toLowerCase().includes(w)))) (await yugiSearch(q)).forEach(c => { if (!byId.has(c.id)) byId.set(c.id, c); });
  // toujours trop peu de résultats avec plusieurs mots : on cherche l'archétype du premier mot
  // et on ajoute les cartes de cet archétype qui n'existent qu'en anglais
  const words = q.split(/\s+/).filter(w => w.length > 1);
  if (byId.size < 3 && words.length > 1) {
    const first = await lookup(words[0]);
    const arch = [...first.values()].map(c => c.archetype).filter(Boolean)[0];
    if (arch) {
      const all = await ygo('cardinfo.php?archetype=' + encodeURIComponent(arch) + '&num=150&offset=0').catch(() => ({ data: [] }));
      const fr = await frIds((all.data || []).map(c => c.id));
      const rest = words.slice(1).map(w => w.toLowerCase());
      (all.data || []).forEach(c => {
        const t = fr.get(c.id); const n = ((t && t.name) || '').toLowerCase();
        if (!t) byId.set(c.id, Object.assign(c, { name_en: c.name, untr: true }));
        else if (rest.some(w => n.includes(w))) byId.set(c.id, t);
      });
    }
  }
  const ql = q.toLowerCase();
  const list = [...byId.values()].slice(0, 80);
  await frYugi(list);
  list.sort((a, b) => score(b, ql) - score(a, ql));
  if (sig.length) list.sort((a, b) => sig.every(w => (b.name || '').toLowerCase().includes(w)) - sig.every(w => (a.name || '').toLowerCase().includes(w)));
  return json({ data: list.slice(0, 50) }, 200, ttlFor(list.slice(0, 50)));
}
// Recherche par nom français officiel sur Yugipedia (cartes que YGOPRODeck n'a pas en français) : chaque mot de 4 lettres ou plus doit apparaître
async function yugiSearch(q) {
  const ws = q.toLowerCase().split(/[\s'’,.:!?-]+/).filter(w => w.length >= 4).slice(0, 3); if (!ws.length) return [];
  // Yugipedia distingue majuscules et minuscules : chaque mot est cherché sous les deux formes (couronne / Couronne)
  const query = ws.map(w => '[[French name::~*' + w + '*||~*' + w[0].toUpperCase() + w.slice(1) + '*]]').join('') + '|?Password|?French name|limit=30';
  try {
    const r = await fetch('https://yugipedia.com/api.php?action=ask&format=json&query=' + encodeURIComponent(query), { headers: UA, cf: { cacheTtlByStatus: { '200-299': 86400, '300-599': 0 }, cacheEverything: true } });
    if (!r.ok) return []; const j = await r.json(); const ids = new Set();
    Object.values((j.query && j.query.results) || {}).forEach(x => ((x.printouts || {}).Password || []).forEach(pw => { const n = Number(pw); if (n) ids.add(n); }));
    if (!ids.size) return [];
    const en = await ygo('cardinfo.php?id=' + [...ids].slice(0, 20).join(',')).catch(() => ({ data: [] }));
    const list = (en.data || []).map(c => Object.assign(c, { name_en: c.name, untr: true })); await frYugi(list); return list;
  } catch (e) { return []; }
}
async function lookup(q) {
  const e = encodeURIComponent(q);
  const [fr, en] = await Promise.all([ygo(('cardinfo.php?fname=' + (e) + '&language=fr&num=40&offset=0')).catch(() => ({ data: [] })), ygo(('cardinfo.php?fname=' + (e) + '&num=40&offset=0')).catch(() => ({ data: [] }))]);
  const byId = new Map(); (fr.data || []).forEach(c => byId.set(c.id, c));
  const missing = (en.data || []).filter(c => !byId.has(c.id)).slice(0, 40);
  if (missing.length) {
    const trm = await frIds(missing.map(c => c.id));
    missing.forEach(c => byId.set(c.id, trm.get(c.id) || Object.assign(c, { name_en: c.name, untr: true })));
  }
  return byId;
}
const score = (c, q) => { const n = (c.name || '').toLowerCase(), m = (c.name_en || '').toLowerCase(); return (n === q || m === q ? 100 : 0) + (n.startsWith(q) || m.startsWith(q) ? 50 : 0) - Math.min(n.length, 40) / 10; };

export default {
  async fetch(req, env, ctx) {
    const r = await route(req, env, ctx);
    if (SAVE.length) ctx.waitUntil(saveFr(env));
    return r;
  }
};
const route = async (req, env, ctx) => {
  {
    const url = new URL(req.url); const p = url.pathname;
    try {
      if (p === '/api/search') return await cached(req, ctx, '/__c/s7?q=' + encodeURIComponent((url.searchParams.get('q') || '').toLowerCase().trim()), 86400, () => search(url));
      if (p === '/api/cards') {
        const ids = (url.searchParams.get('ids') || '').split(',').filter(x => /^\d+$/.test(x)).slice(0, 50);
        if (!ids.length) return json({ data: [] });
        return await cached(req, ctx, '/__c/c5?ids=' + ids.join(','), 86400, async () => {
          const frm = await frIds(ids); const fr = { data: [...frm.values()] };
          const got = new Set((fr.data || []).map(c => String(c.id))); const rest = ids.filter(i => !got.has(i));
          const en = rest.length ? await ygo(('cardinfo.php?id=' + (rest.join(',')))).catch(() => ({ data: [] })) : { data: [] };
          const ens = (en.data || []).map(c => Object.assign(c, { name_en: c.name, untr: true })); await frYugi(ens);
          return json({ data: [...(fr.data || []), ...ens] }, 200, ttlFor(ens));
        });
      }
      if (p === '/api/deck') {
        const u = url.searchParams.get('url') || '';
        if (!/^https:\/\/(www\.)?ygoprodeck\.com\/deck\/[\w-]+$/.test(u)) return json({ error: 'lien' }, 400, 0);
        return await cached(req, ctx, '/__c/deck?u=' + encodeURIComponent(u), 3600, async () => {
          const r = await fetch(u, { headers: UA }); if (!r.ok) return json({ error: 'page' }, 404, 0);
          const html = await r.text(); const out = { main: [], extra: [], side: [] };
          for (const z of ['main', 'extra', 'side']) {
            const m = html.match(new RegExp('var ' + z + 'deckjs\\s*=\\s*\'(\\[[^\']*\\])\''));
            if (m) { try { out[z] = JSON.parse(m[1]).map(Number).filter(Boolean); } catch (e) {} }
          }
          if (!out.main.length) {
            const sec = (id) => { const i = html.indexOf('id="' + id + '"'); if (i < 0) return ''; const j = html.indexOf('id="', i + 10); return html.slice(i, j > 0 ? j : i + 60000); };
            const ids = s => [...s.matchAll(/data-cardid="(\d+)"/g)].map(x => +x[1]);
            out.main = ids(sec('main_deck')); out.extra = ids(sec('extra_deck')); out.side = ids(sec('side_deck'));
          }
          return json(out, 200, 3600);
        });
      }
      if (p === '/api/arch' || p === '/api/pool') {
        const nm = (url.searchParams.get('name') || '').slice(0, 60), race = (url.searchParams.get('race') || '').slice(0, 30), at = (url.searchParams.get('attr') || '').slice(0, 10);
        const q = p === '/api/arch' ? 'archetype=' + encodeURIComponent(nm) : 'race=' + encodeURIComponent(race) + (at ? '&attribute=' + encodeURIComponent(at) : '') + '&num=150&offset=0&sort=new';
        if (p === '/api/arch' ? !nm : !race) return json({ data: [] });
        return await cached(req, ctx, '/__c/' + p.slice(5) + '4?' + q.toLowerCase(), 86400, async () => {
          const en = await ygo('cardinfo.php?' + q).catch(() => ({ data: [] }));
          const list = (en.data || []).slice(0, 150); const fr = await frIds(list.map(c => c.id));
          const out = list.map(c => fr.get(c.id) || Object.assign(c, { name_en: c.name, untr: true })); await frYugi(out);
          return json({ data: out }, 200, ttlFor(out));
        });
      }
      if (p === '/api/archetypes') return await cached(req, ctx, '/__c/arch', 604800, async () => json(await ygo('archetypes.php'), 200, 604800));
      const m = p.match(/^\/card-img\/(small|big|art)\/(\d+)\.jpg$/);
      if (m) return await cached(req, ctx, p, 2592000, async () => {
        const r = await fetch(((IMG) + (m[1] === 'big' ? 'cards' : m[1] === 'art' ? 'cards_cropped' : 'cards_small') + '/' + (m[2]) + '.jpg'), { headers: UA, cf: { cacheTtl: 2592000, cacheEverything: true } });
        if (!r.ok) return new Response('not found', { status: 404 });
        return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=2592000, immutable' } });
      });
    } catch (e) { return json({ error: 'upstream' }, 502, 0); }
    return serveStatic(req, ctx, url);
  }
};

// Fichiers de l'appli : lus dans le dépôt GitHub public, mis en cache par Cloudflare
const SRC = 'https://raw.githubusercontent.com/Dixxwo/Versus-/main/';
const CT = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', webmanifest: 'application/manifest+json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', json: 'application/json', txt: 'text/plain; charset=utf-8', mp3: 'audio/mpeg', wasm: 'application/wasm', gz: 'application/octet-stream' };
const VERSION = '1';
async function serveStatic(req, ctx, url) {
  let p = url.pathname.replace(/^\/+/, '');
  if (!p || p.endsWith('/')) p += 'index.html';
  if (p.includes('..') || p.startsWith('.') || p.startsWith('worker/') || /(^|\/)(CLAUDE|README)\.md$/.test(p)) return new Response('Introuvable', { status: 404 });
  const ext = (p.split('.').pop() || '').toLowerCase();
  if (!CT[ext]) return new Response('Introuvable', { status: 404 });
  const longCache = /^(img|fonts|sim|assets)\//.test(p) || ext === 'png' || ext === 'mp3';
  const ttl = longCache ? 604800 : 60;
  const cache = caches.default; const key = new Request(('https://versus-cache/' + (VERSION) + '/' + (p)));
  let r = await cache.match(key);
  if (!r) {
    const up = await fetch(SRC + p, { cf: { cacheTtl: ttl, cacheEverything: true } });
    if (!up.ok) return new Response('Introuvable', { status: 404 });
    r = new Response(up.body, { headers: { 'content-type': CT[ext], 'cache-control': ('public, max-age=' + (ttl)) } });
    ctx.waitUntil(cache.put(key, r.clone()));
  }
  const h = new Headers(r.headers);
  h.set('x-content-type-options', 'nosniff'); h.set('referrer-policy', 'strict-origin-when-cross-origin');
  h.set('cache-control', longCache ? 'public, max-age=604800' : 'no-cache');
  return new Response(r.body, { status: 200, headers: h });
}

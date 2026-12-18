// Worker Versus : fichiers de l'appli + relais en cache vers YGOPRODeck (API et images)
const API = 'https://db.ygoprodeck.com/api/v7/';
const IMG = 'https://images.ygoprodeck.com/images/';
const UA = { 'user-agent': 'Versus-PWA (perso)' };

async function cached(req, ctx, key, ttl, fetcher) {
  const cache = caches.default; const ck = new Request(new URL(key, req.url).toString());
  let r = await cache.match(ck); if (r) return r;
  r = await fetcher(); if (!r.ok && r.status !== 400) return r;
  r = new Response(r.body, r); r.headers.set('cache-control', `public, max-age=${ttl}`);
  ctx.waitUntil(cache.put(ck, r.clone())); return r;
}
const json = (o, s = 200, ttl = 3600) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${ttl}` } });
async function ygo(q) { const r = await fetch(API + q, { headers: UA, cf: { cacheTtl: 86400, cacheEverything: true } }); if (r.status === 400) return { data: [] }; if (!r.ok) throw new Error('ygo ' + r.status); return r.json(); }

async function search(url) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
  if (q.length < 2) return json({ data: [] });
  const e = encodeURIComponent(q);
  const [fr, en] = await Promise.all([ygo(`cardinfo.php?fname=${e}&language=fr&num=40&offset=0`).catch(() => ({ data: [] })), ygo(`cardinfo.php?fname=${e}&num=40&offset=0`).catch(() => ({ data: [] }))]);
  const byId = new Map(); (fr.data || []).forEach(c => byId.set(c.id, c));
  const missing = (en.data || []).filter(c => !byId.has(c.id)).slice(0, 40);
  if (missing.length) {
    const tr = await ygo(`cardinfo.php?id=${missing.map(c => c.id).join(',')}&language=fr`).catch(() => ({ data: [] }));
    const trm = new Map((tr.data || []).map(c => [c.id, c]));
    missing.forEach(c => byId.set(c.id, trm.get(c.id) || Object.assign(c, { name_en: c.name })));
  }
  const ql = q.toLowerCase();
  const list = [...byId.values()].sort((a, b) => score(b, ql) - score(a, ql)).slice(0, 50);
  return json({ data: list }, 200, 86400);
}
const score = (c, q) => { const n = (c.name || '').toLowerCase(), m = (c.name_en || '').toLowerCase(); return (n === q || m === q ? 100 : 0) + (n.startsWith(q) || m.startsWith(q) ? 50 : 0) - Math.min(n.length, 40) / 10; };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url); const p = url.pathname;
    try {
      if (p === '/api/search') return await cached(req, ctx, '/__c/s?q=' + encodeURIComponent((url.searchParams.get('q') || '').toLowerCase().trim()), 86400, () => search(url));
      if (p === '/api/cards') {
        const ids = (url.searchParams.get('ids') || '').split(',').filter(x => /^\d+$/.test(x)).slice(0, 50);
        if (!ids.length) return json({ data: [] });
        return await cached(req, ctx, '/__c/c?ids=' + ids.join(','), 86400, async () => {
          const fr = await ygo(`cardinfo.php?id=${ids.join(',')}&language=fr`).catch(() => ({ data: [] }));
          const got = new Set((fr.data || []).map(c => String(c.id))); const rest = ids.filter(i => !got.has(i));
          const en = rest.length ? await ygo(`cardinfo.php?id=${rest.join(',')}`).catch(() => ({ data: [] })) : { data: [] };
          return json({ data: [...(fr.data || []), ...(en.data || []).map(c => Object.assign(c, { name_en: c.name }))] }, 200, 86400);
        });
      }
      if (p === '/api/archetypes') return await cached(req, ctx, '/__c/arch', 604800, async () => json(await ygo('archetypes.php'), 200, 604800));
      const m = p.match(/^\/card-img\/(small|big)\/(\d+)\.jpg$/);
      if (m) return await cached(req, ctx, p, 2592000, async () => {
        const r = await fetch(`${IMG}${m[1] === 'big' ? 'cards' : 'cards_small'}/${m[2]}.jpg`, { headers: UA, cf: { cacheTtl: 2592000, cacheEverything: true } });
        if (!r.ok) return new Response('not found', { status: 404 });
        return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=2592000, immutable' } });
      });
    } catch (e) { return json({ error: 'upstream' }, 502, 0); }
    return env.ASSETS.fetch(req);
  }
};

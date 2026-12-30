// Conseils sur un deck : quelles cartes accompagnent les victoires, lesquelles restent bloquées en main.
// Journal S.data.simlog (duels du simulateur, IA comprise) : { d: deck, id, w: 1|0, seen: [codes], stuck: [codes] }. À part de S.data.matches : ne touche ni aux stats ni au classement.
export const MIN = 5, CAP = 200;
export const addLog = (log, e) => [...log.filter(x => x.id !== e.id), e].slice(-CAP);
// duels = [{ w, seen, stuck }], zones = { main, extra } de la version actuelle du deck, max(code) = exemplaires autorisés
export function tips(duels, zones, max = () => 3) {
  const n = duels.length, avg = n ? duels.filter(x => x.w).length / n : 0, good = [], bad = []; if (n < MIN) return { n, avg, good, bad };
  for (const [code, q] of [...Object.entries(zones.main), ...Object.entries(zones.extra)]) {
    const c = +code, L = duels.filter(x => x.seen.includes(c)); if (L.length < 3) continue;
    const w = L.filter(x => x.w).length, k = L.filter(x => x.stuck.includes(c)).length, inMain = !!zones.main[code];
    const lift = (w + 4 * avg) / (L.length + 4) - avg; // ramené vers la moyenne tant qu'il y a peu de duels : une carte vue 3 fois ne passe pas devant une valeur sûre
    if (inMain && k >= 2 && k / L.length >= .25) bad.push({ c, k, n: L.length, r: k / L.length, less: q > 1 });
    else if (lift >= .04 && w >= 2) good.push({ c, w, n: L.length, lift, more: inMain && q < Math.min(3, max(c)) });
  }
  return { n, avg, good: good.sort((a, b) => b.lift - a.lift).slice(0, 5), bad: bad.sort((a, b) => b.r - a.r || b.k - a.k).slice(0, 5) };
}

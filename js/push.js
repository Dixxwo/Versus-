// Notifications sur le téléphone (Web Push) : échanges reçus et défi du jour.
// Sur iPhone, seulement depuis l'appli ajoutée à l'écran d'accueil (iOS 16.4 ou plus récent).
import { toast } from './core.js';
import { api, whoami } from './online.js';
const VAPID = 'BHLMOxBlQ7ZObjsv-TAfEuyb7vRx15seu6vwaVXXyvB4BLPfu1MkiFlJPtdUBgyThq5CUuKcpE_TqEMkSQBiVh0';
const b64 = s => { const p = (s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(p), c => c.charCodeAt(0)); };
const ios = /iP(hone|ad|od)/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
export function pushState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return ios && !standalone ? 'install' : 'none';
  return Notification.permission === 'denied' ? 'denied' : 'ok';
}
async function current() { const r = await navigator.serviceWorker.ready; return r.pushManager.getSubscription(); }
export async function pushInfo() { if (pushState() !== 'ok') return null; try { const s = await current(); if (!s) return null; return (await api.pushGet(s.endpoint)) || null; } catch (e) { return null; } }
export async function pushOn(prefs = { trades: true, daily: true }) {
  if (!(await whoami())) throw new Error('Connecte-toi à ton compte en ligne pour recevoir des notifications');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications refusées : autorise-les dans les réglages du téléphone');
  const r = await navigator.serviceWorker.ready;
  const s = (await r.pushManager.getSubscription()) || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
  const j = s.toJSON(); await api.pushSave({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, ...prefs }); return prefs;
}
export async function pushSet(prefs) { const s = await current(); if (!s) return pushOn(prefs); await api.pushSave({ endpoint: s.endpoint, p256dh: s.toJSON().keys.p256dh, auth: s.toJSON().keys.auth, ...prefs }); }
export async function pushOff() { const s = await current(); if (!s) return; try { await api.pushDel(s.endpoint); } catch (e) {} await s.unsubscribe().catch(() => {}); toast('Notifications coupées sur ce téléphone'); }

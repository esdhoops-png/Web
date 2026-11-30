// Avisos del navegador (Web Push estándar con claves VAPID).
import { api, config, demo } from './data.js';

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function b64ToUint8(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export async function registerSW() {
  if (!('serviceWorker' in navigator)) return null;
  try { return await navigator.serviceWorker.register('sw.js'); } catch { return null; }
}

export const permission = () => ('Notification' in window ? Notification.permission : 'unsupported');

/** Activa los avisos. Devuelve 'push' (llegan con la app cerrada) o 'open' (solo con la app abierta). */
export async function enablePush() {
  if (!('Notification' in window)) throw new Error('Este navegador no admite avisos. En iPhone, añade primero la app a la pantalla de inicio.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Los avisos están bloqueados. Actívalos en los ajustes del navegador para este sitio.');
  if (demo || !pushSupported() || !config.vapidPublicKey) return 'open';
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(config.vapidPublicKey) });
  await api.savePush(sub);
  return 'push';
}

export async function disablePush() {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub) { await api.removePush(sub.endpoint); await sub.unsubscribe(); }
}

/** Aviso local mientras la app está abierta (o en segundo plano con el permiso concedido). */
export async function localNotify(title, body) {
  if (permission() !== 'granted') return;
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) await reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/favicon-64.png', data: { link: '#/solicitudes' } });
    else new Notification(title, { body, icon: 'icons/icon-192.png' });
  } catch { /* el navegador no lo permite en este contexto */ }
}

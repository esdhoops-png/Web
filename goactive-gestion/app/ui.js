// Piezas de interfaz compartidas por la app de gestión y la página de reserva.
import { h } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import htm from 'htm';

export const html = htm.bind(h);

// ---------- recarga de datos ----------
let version = 0;
const watchers = new Set();
/** Avisa a todas las pantallas de que los datos han cambiado. */
export function bump() { version++; watchers.forEach((f) => f(version)); }

/** Carga asíncrona que se repite cuando cambian `deps` o alguien llama a bump(). */
export function useData(loader, deps = []) {
  const [state, set] = useState({ data: null, error: null, loading: true });
  const [v, setV] = useState(version);
  useEffect(() => { watchers.add(setV); return () => watchers.delete(setV); }, []);
  useEffect(() => {
    let alive = true;
    loader().then((data) => alive && set({ data, error: null, loading: false }))
      .catch((error) => alive && set((s) => ({ ...s, error, loading: false })));
    return () => { alive = false; };
  }, [...deps, v]);
  return state;
}

// ---------- avisos breves ----------
let pushToast = null;
export function toast(text, kind = 'ok') { if (pushToast) pushToast({ text, kind, id: Date.now() + Math.random() }); }
export function Toasts() {
  const [items, set] = useState([]);
  useEffect(() => {
    pushToast = (t) => { set((l) => [...l, t]); setTimeout(() => set((l) => l.filter((x) => x.id !== t.id)), 3800); };
    return () => { pushToast = null; };
  }, []);
  return html`<div class="toasts" role="status" aria-live="polite">${items.map((t) => html`<div key=${t.id} class=${'toast ' + t.kind}>${t.text}</div>`)}</div>`;
}
/** Ejecuta una acción y enseña el error si falla. Devuelve true si salió bien. */
export async function run(fn, okText) {
  try { await fn(); if (okText) toast(okText); bump(); return true; }
  catch (e) { toast(e.message || 'Algo ha fallado. Inténtalo otra vez.', 'err'); return false; }
}

// ---------- iconos (trazos simples) ----------
const PATHS = {
  calendar: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  inbox: 'M4 13l2.5-8h11L20 13M4 13v6h16v-6M4 13h4.5a3.5 3.5 0 0 0 7 0H20',
  users: 'M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19M10 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 19v-1.5a3.5 3.5 0 0 0-2.5-3.3M15 3.7a3.5 3.5 0 0 1 0 6.6',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  plus: 'M12 5v14M5 12h14',
  phone: 'M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z',
  chat: 'M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
  left: 'M14.5 5.5L8 12l6.5 6.5',
  right: 'M9.5 5.5L16 12l-6.5 6.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  trash: 'M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7'
};
export const Icon = ({ name, size = 20 }) => html`<svg class="ico" width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${PATHS[name]} /></svg>`;

export const Logo = ({ size = 34 }) => html`<img class="logo" src="icons/logo.svg" width=${size} height=${size} alt="" />`;

// ---------- ventana modal ----------
export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    ref.current && ref.current.focus();
    document.body.classList.add('no-scroll');
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('no-scroll'); prev && prev.focus && prev.focus(); };
  }, []);
  return html`<div class="modal-back" onMouseDown=${(e) => e.target === e.currentTarget && onClose()}>
    <div class="modal" role="dialog" aria-modal="true" aria-label=${title} tabindex="-1" ref=${ref}>
      <header class="modal-head"><h2>${title}</h2><button class="icon-btn" onClick=${onClose} aria-label="Cerrar"><${Icon} name="x" /></button></header>
      <div class="modal-body">${children}</div>
    </div>
  </div>`;
}

/** Botón de borrado en dos pasos (sin ventanas del navegador). */
export function ConfirmButton({ label, confirmLabel = 'Pulsa otra vez para confirmar', onConfirm, className = 'btn danger' }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3500); return () => clearTimeout(t); }, [armed]);
  return html`<button type="button" class=${className + (armed ? ' armed' : '')} onClick=${() => (armed ? onConfirm() : setArmed(true))}>${armed ? confirmLabel : label}</button>`;
}

export const STATUS = {
  pending: ['Pendiente', 'st-pending'],
  confirmed: ['Confirmada', 'st-confirmed'],
  done: ['Realizada', 'st-done'],
  cancelled: ['Cancelada', 'st-cancelled'],
  no_show: ['No vino', 'st-noshow']
};
export const Chip = ({ status }) => html`<span class=${'chip ' + STATUS[status][1]}>${STATUS[status][0]}</span>`;

export function Empty({ title, text, children }) {
  return html`<div class="empty"><p class="empty-t">${title}</p>${text && html`<p>${text}</p>`}${children}</div>`;
}

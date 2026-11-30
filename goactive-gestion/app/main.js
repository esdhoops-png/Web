// GoActive Gestión — app privada: agenda, solicitudes, pacientes y ajustes.
import { render } from 'preact';
import { useState, useEffect, useMemo } from 'preact/hooks';
import { api, config, demo } from './data.js';
import { html, useData, bump, run, toast, Toasts, Icon, Logo, Modal, ConfirmButton, Chip, Empty } from './ui.js';
import { today, addDays, mondayOf, dow, parts, toUtc, addMin, fmtDay, fmtWhen, freeSlots, waNumber, WEEKDAYS } from './time.js';
import { registerSW, enablePush, disablePush, permission, localNotify } from './push.js';

// ---------- rutas (hash) ----------
const parseRoute = () => { const [name = 'agenda', id] = location.hash.replace(/^#\/?/, '').split('/'); return { name: name || 'agenda', id }; };
function useRoute() {
  const [r, set] = useState(parseRoute());
  useEffect(() => { const f = () => set(parseRoute()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return r;
}
const go = (path) => { location.hash = '#/' + path; };

const waLink = (a, kind) => {
  const p = parts(a.starts_at);
  const when = `${fmtDay(p.date).toLowerCase()} a las ${p.time}`;
  const text = kind === 'confirm'
    ? `Hola ${a.patient.name.split(' ')[0]}, te confirmo tu cita en ${config.clinic} el ${when}. ¡Nos vemos!`
    : `Hola ${a.patient.name.split(' ')[0]}, sobre tu solicitud de cita en ${config.clinic} del ${when}: no tengo ese hueco disponible. ¿Te viene bien otra hora?`;
  return `https://wa.me/${waNumber(a.patient.phone)}?text=${encodeURIComponent(text)}`;
};

// ============================================================================
// Acceso
// ============================================================================
function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await api.signIn(email.trim(), password); } catch (err) { setError(err.message); }
    setBusy(false);
  };
  return html`<main class="login">
    <form class="login-card" onSubmit=${submit}>
      <${Logo} size=${56} />
      <h1>GoActive Gestión</h1>
      <p class="muted">Agenda, solicitudes de cita y pacientes.</p>
      <label for="login-email">Correo</label>
      <input id="login-email" type="email" autocomplete="username" required value=${email} onInput=${(e) => setEmail(e.target.value)} />
      <label for="login-pass">Contraseña</label>
      <input id="login-pass" type="password" autocomplete="current-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} />
      ${error && html`<p class="form-error" role="alert">${error}</p>`}
      <button class="btn primary block" disabled=${busy}>${busy ? 'Entrando…' : 'Entrar'}</button>
    </form>
  </main>`;
}

// ============================================================================
// Cita: ficha y formulario
// ============================================================================
function AppointmentSheet({ appt, onClose, onEdit }) {
  const p = parts(appt.starts_at);
  const act = async (status, text) => { if (await run(() => api.setStatus(appt.id, status), text)) onClose(); };
  const active = appt.status === 'pending' || appt.status === 'confirmed';
  return html`<${Modal} title="Cita" onClose=${onClose}>
    <div class="sheet-top">
      <div>
        <p class="sheet-when">${fmtDay(p.date)}</p>
        <p class="sheet-time">${p.time} – ${parts(appt.ends_at).time}</p>
      </div>
      <${Chip} status=${appt.status} />
    </div>
    <dl class="facts">
      <div><dt>Paciente</dt><dd><a href=${'#/pacientes/' + appt.patient_id} onClick=${onClose}>${appt.patient.name}</a></dd></div>
      <div><dt>Servicio</dt><dd>${appt.service ? `${appt.service.name} · ${appt.service.duration_min} min` : 'Sin servicio'}</dd></div>
      <div><dt>Origen</dt><dd>${appt.source === 'web' ? 'Pedida desde la web' : 'Creada en la app'}</dd></div>
      ${appt.note && html`<div><dt>Comentario</dt><dd>${appt.note}</dd></div>`}
    </dl>
    ${appt.patient.phone && html`<div class="row">
      <a class="btn" href=${'tel:' + appt.patient.phone}><${Icon} name="phone" size=${18} /> ${appt.patient.phone}</a>
      <a class="btn" href=${waLink(appt, 'confirm')} target="_blank" rel="noopener"><${Icon} name="chat" size=${18} /> WhatsApp</a>
    </div>`}
    <div class="actions">
      ${appt.status === 'pending' && html`<button class="btn primary" onClick=${() => act('confirmed', 'Cita confirmada')}><${Icon} name="check" size=${18} /> Confirmar</button>`}
      ${appt.status === 'confirmed' && html`<button class="btn primary" onClick=${() => act('done', 'Marcada como realizada')}><${Icon} name="check" size=${18} /> Realizada</button>`}
      ${appt.status === 'confirmed' && html`<button class="btn" onClick=${() => act('no_show', 'Marcada como «no vino»')}>No vino</button>`}
      ${active && html`<button class="btn" onClick=${onEdit}>Cambiar</button>`}
      ${active && html`<${ConfirmButton} label=${appt.status === 'pending' ? 'Rechazar' : 'Cancelar cita'} onConfirm=${() => act('cancelled', 'Cita cancelada')} />`}
      ${!active && html`<button class="btn" onClick=${() => act('confirmed', 'Cita recuperada')}>Volver a confirmada</button>`}
    </div>
  <//>`;
}

function AppointmentForm({ initial = {}, onClose }) {
  const editing = !!initial.id;
  const start = initial.starts_at ? parts(initial.starts_at) : null;
  const [f, setF] = useState({
    patient_id: initial.patient_id || '',
    name: '', phone: '',
    service_id: initial.service_id || '',
    date: start ? start.date : (initial.date || today()),
    time: start ? start.time : '',
    custom: false,
    note: initial.note || ''
  });
  const up = (patch) => setF((s) => ({ ...s, ...patch }));
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  const { data: base } = useData(async () => ({ settings: await api.getSettings(), services: await api.listServices() }));
  const { data: patients } = useData(() => api.listPatients(q), [q]);
  const { data: day } = useData(async () => {
    const from = toUtc(f.date, '00:00'), to = toUtc(addDays(f.date, 1), '00:00');
    return { appts: await api.listAppointments(from, to), blocks: await api.listBlocks(from, to) };
  }, [f.date]);

  const services = base ? base.services.filter((s) => s.active || s.id === f.service_id) : [];
  useEffect(() => { if (!f.service_id && services.length) up({ service_id: services[0].id }); }, [services.length]);
  const service = services.find((s) => s.id === f.service_id);
  const chosen = patients && patients.find((p) => p.id === f.patient_id);
  const slots = useMemo(() => (base && day && service
    ? freeSlots({ date: f.date, duration: service.duration_min, settings: base.settings, appts: day.appts, blocks: day.blocks, ignoreId: initial.id })
    : []), [base, day, service, f.date]);
  const outside = f.time && !slots.includes(f.time);

  const submit = async (e) => {
    e.preventDefault();
    if (!service) return toast('Elige un servicio.', 'err');
    if (!f.time) return toast('Elige una hora.', 'err');
    if (!f.patient_id && f.name.trim().length < 2) return toast('Elige un paciente o escribe el nombre del nuevo.', 'err');
    setBusy(true);
    const st = toUtc(f.date, f.time);
    const ok = await run(() => api.saveAppointment({
      id: initial.id, patient_id: f.patient_id || null, patient: { name: f.name, phone: f.phone },
      service_id: service.id, starts_at: st, ends_at: new Date(st.getTime() + service.duration_min * 60000),
      status: 'confirmed', note: f.note
    }), editing ? 'Cita actualizada' : 'Cita creada');
    setBusy(false);
    if (ok) onClose();
  };

  return html`<${Modal} title=${editing ? 'Cambiar cita' : 'Nueva cita'} onClose=${onClose}>
    <form class="form" onSubmit=${submit}>
      ${editing ? html`<p class="who">${initial.patient.name}</p>` : html`<fieldset>
        <legend>Paciente</legend>
        ${f.patient_id && chosen ? html`<div class="picked"><span>${chosen.name}${chosen.phone ? ` · ${chosen.phone}` : ''}</span><button type="button" class="link" onClick=${() => up({ patient_id: '' })}>Cambiar</button></div>` : html`
          <label for="ap-search">Buscar paciente</label>
          <input id="ap-search" type="search" placeholder="Nombre o teléfono" value=${q} onInput=${(e) => setQ(e.target.value)} />
          ${q.trim() && patients && html`<ul class="pick-list">
            ${patients.slice(0, 6).map((p) => html`<li key=${p.id}><button type="button" onClick=${() => { up({ patient_id: p.id }); setQ(''); }}>${p.name}<span>${p.phone || ''}</span></button></li>`)}
            ${!patients.length && html`<li class="muted pad">No hay nadie con ese nombre. Créalo aquí debajo.</li>`}
          </ul>`}
          <p class="or">o paciente nuevo</p>
          <div class="grid2">
            <div><label for="ap-name">Nombre y apellidos</label><input id="ap-name" value=${f.name} onInput=${(e) => up({ name: e.target.value })} /></div>
            <div><label for="ap-phone">Teléfono</label><input id="ap-phone" type="tel" inputmode="tel" value=${f.phone} onInput=${(e) => up({ phone: e.target.value })} /></div>
          </div>`}
      </fieldset>`}

      <div class="grid2">
        <div><label for="ap-service">Servicio</label>
          <select id="ap-service" value=${f.service_id} onChange=${(e) => up({ service_id: e.target.value, time: f.custom ? f.time : '' })}>
            ${services.map((s) => html`<option value=${s.id}>${s.name} · ${s.duration_min} min</option>`)}
          </select></div>
        <div><label for="ap-date">Día</label><input id="ap-date" type="date" required value=${f.date} onChange=${(e) => e.target.value && up({ date: e.target.value, time: f.custom ? f.time : '' })} /></div>
      </div>

      <fieldset>
        <legend>Hora · ${fmtDay(f.date)}</legend>
        ${!f.custom && html`<div class="slots">
          ${slots.map((t) => html`<button type="button" key=${t} class=${'slot' + (f.time === t ? ' on' : '')} aria-pressed=${f.time === t} onClick=${() => up({ time: t })}>${t}</button>`)}
          ${!slots.length && html`<p class="muted">No quedan huecos libres dentro del horario de ese día.</p>`}
        </div>`}
        ${f.custom && html`<div><label for="ap-time">Hora de inicio</label><input id="ap-time" type="time" required value=${f.time} onChange=${(e) => up({ time: e.target.value })} /></div>`}
        ${f.custom && outside && html`<p class="warn">Esa hora queda fuera del horario o se solapa con otra cita. Puedes guardarla igualmente.</p>`}
        <button type="button" class="link" onClick=${() => up({ custom: !f.custom })}>${f.custom ? 'Ver huecos libres' : 'Poner otra hora a mano'}</button>
      </fieldset>

      <div><label for="ap-note">Nota de la cita (opcional)</label><input id="ap-note" maxlength="300" value=${f.note} onInput=${(e) => up({ note: e.target.value })} /></div>
      <button class="btn primary block" disabled=${busy}>${busy ? 'Guardando…' : (editing ? 'Guardar cambios' : 'Crear cita')}</button>
    </form>
  <//>`;
}

// ============================================================================
// Agenda
// ============================================================================
function ApptCard({ a, onOpen, showDay }) {
  const p = parts(a.starts_at);
  return html`<button class=${'appt ' + a.status} onClick=${() => onOpen(a)}>
    <span class="appt-time">${showDay ? html`<small>${fmtDay(p.date, 'short')}</small>` : null}${p.time}<small>${parts(a.ends_at).time}</small></span>
    <span class="appt-main"><strong>${a.patient.name}</strong><span>${a.service ? a.service.name : 'Cita'}${a.note ? ` · ${a.note}` : ''}</span></span>
    <${Chip} status=${a.status} />
  </button>`;
}

function Agenda({ openAppt, newAppt }) {
  const [date, setDate] = useState(today());
  const [mode, setMode] = useState('dia');
  const monday = mondayOf(date);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const { data, error } = useData(async () => {
    const from = toUtc(monday, '00:00'), to = toUtc(addDays(monday, 7), '00:00');
    return { appts: await api.listAppointments(from, to), blocks: await api.listBlocks(from, to), settings: await api.getSettings() };
  }, [monday]);

  const live = (a) => a.status !== 'cancelled';
  const ofDay = (d) => (data ? data.appts.filter((a) => parts(a.starts_at).date === d) : []);
  const blocksOf = (d) => (data ? data.blocks.filter((b) => parts(b.starts_at).date <= d && parts(new Date(new Date(b.ends_at).getTime() - 1)).date >= d) : []);
  const list = ofDay(date);
  const hours = data ? (data.settings.hours[dow(date)] || []) : [];

  return html`<section class="view">
    <header class="view-head">
      <div>
        <p class="kicker">${fmtDay(monday, 'month')}</p>
        <h1>${date === today() ? 'Hoy' : fmtDay(date)}</h1>
      </div>
      <div class="head-tools">
        <div class="seg" role="group" aria-label="Vista">
          <button class=${mode === 'dia' ? 'on' : ''} aria-pressed=${mode === 'dia'} onClick=${() => setMode('dia')}>Día</button>
          <button class=${mode === 'semana' ? 'on' : ''} aria-pressed=${mode === 'semana'} onClick=${() => setMode('semana')}>Semana</button>
        </div>
        <button class="btn primary" onClick=${() => newAppt({ date })}><${Icon} name="plus" size=${18} /> Nueva cita</button>
      </div>
    </header>

    <nav class="weekbar" aria-label="Semana">
      <button class="icon-btn" onClick=${() => setDate(addDays(date, -7))} aria-label="Semana anterior"><${Icon} name="left" /></button>
      <div class="days">
        ${days.map((d) => {
          const n = ofDay(d).filter(live).length;
          return html`<button key=${d} class=${'day' + (d === date ? ' on' : '') + (d === today() ? ' today' : '')} aria-pressed=${d === date} onClick=${() => { setDate(d); setMode('dia'); }}>
            <span class="day-wd">${fmtDay(d, 'wd')}</span><span class="day-n">${+d.slice(8)}</span>
            <span class="day-c">${n ? `${n} cita${n > 1 ? 's' : ''}` : '—'}</span>
          </button>`;
        })}
      </div>
      <button class="icon-btn" onClick=${() => setDate(addDays(date, 7))} aria-label="Semana siguiente"><${Icon} name="right" /></button>
      ${date !== today() && html`<button class="btn small" onClick=${() => setDate(today())}>Hoy</button>`}
    </nav>

    ${error && html`<p class="form-error">No se ha podido cargar la agenda: ${error.message}</p>`}

    ${mode === 'dia' && data && html`<div class="daylist">
      <p class="hours-line"><${Icon} name="clock" size=${16} /> ${hours.length ? hours.map(([a, b]) => `${a}–${b}`).join(' · ') : 'Día sin horario de consulta'}</p>
      ${blocksOf(date).map((b) => html`<p key=${b.id} class="block-line">Ausencia: ${b.reason || 'sin motivo'} · ${fmtWhen(b.starts_at)} → ${fmtWhen(b.ends_at)}</p>`)}
      ${list.map((a) => html`<${ApptCard} key=${a.id} a=${a} onOpen=${openAppt} />`)}
      ${!list.length && html`<${Empty} title="Sin citas este día" text="Crea una con «Nueva cita» o espera a que entren solicitudes desde la web." />`}
    </div>`}

    ${mode === 'semana' && data && html`<div class="weekgrid">
      ${days.map((d) => html`<div key=${d} class=${'wcol' + (d === today() ? ' today' : '')}>
        <button class="wcol-h" onClick=${() => { setDate(d); setMode('dia'); }}>${fmtDay(d, 'short')}</button>
        ${ofDay(d).filter(live).map((a) => html`<button key=${a.id} class=${'wappt ' + a.status} onClick=${() => openAppt(a)}><b>${parts(a.starts_at).time}</b> ${a.patient.name}</button>`)}
        ${!ofDay(d).filter(live).length && html`<p class="wcol-e">—</p>`}
      </div>`)}
    </div>`}
  </section>`;
}

// ============================================================================
// Solicitudes
// ============================================================================
function Requests({ openAppt }) {
  const { data } = useData(() => api.listPending());
  const [done, setDone] = useState(null); // última solicitud resuelta, para avisar al paciente
  const resolve = async (a, status) => {
    if (await run(() => api.setStatus(a.id, status), status === 'confirmed' ? 'Cita confirmada' : 'Solicitud rechazada')) setDone({ a, status });
  };
  return html`<section class="view">
    <header class="view-head"><div><p class="kicker">Reservas desde la web</p><h1>Solicitudes</h1></div></header>
    ${done && done.a.patient.phone && html`<div class="notice">
      <p><strong>${done.status === 'confirmed' ? 'Confirmada.' : 'Rechazada.'}</strong> Avisa a ${done.a.patient.name} para que lo sepa:</p>
      <div class="row">
        <a class="btn primary" href=${waLink(done.a, done.status === 'confirmed' ? 'confirm' : 'reject')} target="_blank" rel="noopener"><${Icon} name="chat" size=${18} /> Avisar por WhatsApp</a>
        <a class="btn" href=${'tel:' + done.a.patient.phone}><${Icon} name="phone" size=${18} /> Llamar</a>
        <button class="btn" onClick=${() => setDone(null)}>Hecho</button>
      </div>
    </div>`}
    ${data && data.map((a) => html`<article key=${a.id} class="req">
      <button class="req-main" onClick=${() => openAppt(a)}>
        <span class="req-when">${fmtWhen(a.starts_at)}</span>
        <strong>${a.patient.name}</strong>
        <span>${a.service ? `${a.service.name} · ${a.service.duration_min} min` : 'Cita'}${a.patient.phone ? ` · ${a.patient.phone}` : ''}</span>
        ${a.note && html`<span class="req-note">«${a.note}»</span>`}
      </button>
      <div class="req-actions">
        <button class="btn primary" onClick=${() => resolve(a, 'confirmed')}><${Icon} name="check" size=${18} /> Confirmar</button>
        <${ConfirmButton} label="Rechazar" onConfirm=${() => resolve(a, 'cancelled')} className="btn" />
      </div>
    </article>`)}
    ${data && !data.length && html`<${Empty} title="No hay solicitudes pendientes" text="Cuando alguien pida cita desde la web aparecerá aquí para que la confirmes." />`}
  </section>`;
}

// ============================================================================
// Pacientes
// ============================================================================
function PatientForm({ initial = {}, onClose }) {
  const [f, setF] = useState({ name: initial.name || '', phone: initial.phone || '', email: initial.email || '', notes: initial.notes || '' });
  const up = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    let id;
    if (await run(async () => { id = await api.savePatient({ id: initial.id, ...f }); }, 'Paciente guardado')) { onClose(); if (!initial.id) go('pacientes/' + id); }
  };
  return html`<${Modal} title=${initial.id ? 'Editar paciente' : 'Nuevo paciente'} onClose=${onClose}>
    <form class="form" onSubmit=${submit}>
      <div><label for="pt-name">Nombre y apellidos</label><input id="pt-name" required minlength="2" maxlength="80" value=${f.name} onInput=${up('name')} /></div>
      <div class="grid2">
        <div><label for="pt-phone">Teléfono</label><input id="pt-phone" type="tel" inputmode="tel" value=${f.phone} onInput=${up('phone')} /></div>
        <div><label for="pt-email">Correo (opcional)</label><input id="pt-email" type="email" value=${f.email} onInput=${up('email')} /></div>
      </div>
      <div><label for="pt-notes">Notas administrativas</label>
        <textarea id="pt-notes" rows="3" maxlength="500" value=${f.notes} onInput=${up('notes')}></textarea>
        <p class="hint">Solo organización: preferencias de horario, quién lo recomienda… Aquí no va información clínica.</p></div>
      <button class="btn primary block">Guardar</button>
    </form>
  <//>`;
}

function Patients() {
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const { data } = useData(() => api.listPatients(q), [q]);
  return html`<section class="view">
    <header class="view-head">
      <div><p class="kicker">${data ? `${data.length} ${q ? 'encontrados' : 'en total'}` : ' '}</p><h1>Pacientes</h1></div>
      <button class="btn primary" onClick=${() => setAdding(true)}><${Icon} name="plus" size=${18} /> Nuevo paciente</button>
    </header>
    <label class="sr" for="pt-q">Buscar paciente</label>
    <input id="pt-q" class="search" type="search" placeholder="Buscar por nombre o teléfono" value=${q} onInput=${(e) => setQ(e.target.value)} />
    <ul class="plist">
      ${data && data.map((p) => html`<li key=${p.id}><a href=${'#/pacientes/' + p.id}><span class="avatar" aria-hidden="true">${p.name.trim()[0].toUpperCase()}</span><strong>${p.name}</strong><span>${p.phone || 'Sin teléfono'}</span></a></li>`)}
    </ul>
    ${data && !data.length && html`<${Empty} title=${q ? 'Nadie con ese nombre o teléfono' : 'Todavía no hay pacientes'} text="Se crean solos cuando alguien pide cita, o puedes añadirlos tú." />`}
    ${adding && html`<${PatientForm} onClose=${() => setAdding(false)} />`}
  </section>`;
}

function PatientDetail({ id, openAppt, newAppt }) {
  const { data: p, error } = useData(() => api.getPatient(id), [id]);
  const [editing, setEditing] = useState(false);
  if (error) return html`<section class="view"><${Empty} title="No se encuentra ese paciente"><a class="btn" href="#/pacientes">Volver a pacientes</a><//></section>`;
  if (!p) return html`<section class="view"><p class="muted">Cargando…</p></section>`;
  const now = new Date().toISOString();
  const next = p.appointments.filter((a) => a.starts_at >= now && a.status !== 'cancelled').reverse();
  const past = p.appointments.filter((a) => !(a.starts_at >= now && a.status !== 'cancelled'));
  const withPatient = (a) => ({ ...a, patient: p });
  return html`<section class="view">
    <a class="back" href="#/pacientes"><${Icon} name="left" size=${18} /> Pacientes</a>
    <header class="view-head">
      <div><p class="kicker">Paciente</p><h1>${p.name}</h1></div>
      <div class="head-tools">
        <button class="btn" onClick=${() => setEditing(true)}>Editar</button>
        <button class="btn primary" onClick=${() => newAppt({ patient_id: p.id })}><${Icon} name="plus" size=${18} /> Nueva cita</button>
      </div>
    </header>
    ${p.phone && html`<div class="row">
      <a class="btn" href=${'tel:' + p.phone}><${Icon} name="phone" size=${18} /> ${p.phone}</a>
      <a class="btn" href=${'https://wa.me/' + waNumber(p.phone)} target="_blank" rel="noopener"><${Icon} name="chat" size=${18} /> WhatsApp</a>
    </div>`}
    ${p.email && html`<p class="muted">${p.email}</p>`}
    ${p.notes && html`<p class="notes">${p.notes}</p>`}
    <h2 class="sub">Próximas citas</h2>
    <div class="daylist">${next.map((a) => html`<${ApptCard} key=${a.id} a=${withPatient(a)} onOpen=${openAppt} showDay />`)}${!next.length && html`<p class="muted">No tiene citas por delante.</p>`}</div>
    <h2 class="sub">Historial</h2>
    <div class="daylist">${past.map((a) => html`<${ApptCard} key=${a.id} a=${withPatient(a)} onOpen=${openAppt} showDay />`)}${!past.length && html`<p class="muted">Sin citas anteriores.</p>`}</div>
    <div class="danger-zone">
      <${ConfirmButton} label="Borrar paciente y sus citas" onConfirm=${async () => { if (await run(() => api.deletePatient(p.id), 'Paciente borrado')) go('pacientes'); }} />
    </div>
    ${editing && html`<${PatientForm} initial=${p} onClose=${() => setEditing(false)} />`}
  </section>`;
}

// ============================================================================
// Ajustes
// ============================================================================
function HoursEditor({ hours, onChange }) {
  const set = (d, ranges) => onChange({ ...hours, [d]: ranges });
  return html`<div class="hours">
    ${WEEKDAYS.map(([d, name]) => {
      const ranges = hours[d] || [];
      return html`<div key=${d} class="hours-row">
        <label class="check"><input type="checkbox" checked=${ranges.length > 0} onChange=${(e) => set(d, e.target.checked ? [['09:00', '13:00']] : [])} /> <span>${name}</span></label>
        <div class="ranges">
          ${ranges.map((r, i) => html`<span key=${i} class="range">
            <input type="time" aria-label=${`${name}, tramo ${i + 1}, desde`} value=${r[0]} onChange=${(e) => set(d, ranges.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} />
            <span>a</span>
            <input type="time" aria-label=${`${name}, tramo ${i + 1}, hasta`} value=${r[1]} onChange=${(e) => set(d, ranges.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} />
            <button type="button" class="icon-btn" aria-label=${`Quitar tramo ${i + 1} del ${name}`} onClick=${() => set(d, ranges.filter((_, j) => j !== i))}><${Icon} name="x" size=${16} /></button>
          </span>`)}
          ${ranges.length > 0 && ranges.length < 3 && html`<button type="button" class="link" onClick=${() => set(d, [...ranges, [addMin(ranges[ranges.length - 1][1], 60), addMin(ranges[ranges.length - 1][1], 240)]])}>+ tramo</button>`}
          ${!ranges.length && html`<span class="muted">Cerrado</span>`}
        </div>
      </div>`;
    })}
  </div>`;
}

function ServiceRow({ s, onDone }) {
  const [f, setF] = useState({ name: s.name || '', duration_min: s.duration_min || 60, price: s.price ?? '', active: s.active !== false, sort: s.sort || 0 });
  const up = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const key = s.id || 'new';
  const save = async (e) => { e.preventDefault(); if (await run(() => api.saveService({ id: s.id, ...f }), 'Servicio guardado')) onDone && onDone(); };
  return html`<form class="svc" onSubmit=${save}>
    <div class="svc-name"><label for=${'sv-n-' + key}>Nombre</label><input id=${'sv-n-' + key} required minlength="2" maxlength="80" value=${f.name} onInput=${up('name')} /></div>
    <div><label for=${'sv-d-' + key}>Minutos</label><input id=${'sv-d-' + key} type="number" min="5" max="480" step="5" required value=${f.duration_min} onInput=${up('duration_min')} /></div>
    <div><label for=${'sv-p-' + key}>Precio €</label><input id=${'sv-p-' + key} type="number" min="0" step="0.5" placeholder="—" value=${f.price} onInput=${up('price')} /></div>
    <label class="check"><input type="checkbox" checked=${f.active} onChange=${up('active')} /> <span>Se ofrece</span></label>
    <div class="svc-btns">
      <button class="btn small primary">Guardar</button>
      ${s.id && html`<${ConfirmButton} label="Borrar" confirmLabel="¿Seguro?" className="btn small" onConfirm=${() => run(() => api.deleteService(s.id), 'Servicio borrado')} />`}
    </div>
  </form>`;
}

function Settings({ user }) {
  const { data } = useData(async () => ({
    settings: await api.getSettings(), services: await api.listServices(),
    blocks: await api.listBlocks(new Date(), new Date(Date.now() + 366 * 864e5))
  }));
  const [s, setS] = useState(null);
  const [addSvc, setAddSvc] = useState(false);
  const [blk, setBlk] = useState({ from: today(), to: today(), reason: '' });
  const [perm, setPerm] = useState(permission());
  useEffect(() => { if (data && !s) setS(data.settings); }, [data]);
  if (!data || !s) return html`<section class="view"><p class="muted">Cargando…</p></section>`;

  const up = (patch) => setS((x) => ({ ...x, ...patch }));
  const bad = Object.values(s.hours).some((rs) => rs.some(([a, b]) => !a || !b || a >= b));
  const saveSettings = () => (bad ? toast('Revisa el horario: cada tramo tiene que acabar después de empezar.', 'err') : run(() => api.saveSettings(s), 'Ajustes guardados'));
  const bookingUrl = new URL('reservar.html', location.href).href;
  const copy = async () => { try { await navigator.clipboard.writeText(bookingUrl); toast('Enlace copiado'); } catch { toast('Selecciona el enlace y cópialo a mano.', 'err'); } };
  const addBlock = async (e) => {
    e.preventDefault();
    if (blk.to < blk.from) return toast('La ausencia tiene que acabar después de empezar.', 'err');
    if (await run(() => api.saveBlock({ starts_at: toUtc(blk.from, '00:00'), ends_at: toUtc(addDays(blk.to, 1), '00:00'), reason: blk.reason }), 'Ausencia guardada')) setBlk({ from: today(), to: today(), reason: '' });
  };
  const turnOn = async () => {
    try { const mode = await enablePush(); setPerm(permission()); toast(mode === 'push' ? 'Avisos activados en este dispositivo' : 'Avisos activados mientras la app esté abierta'); }
    catch (e) { setPerm(permission()); toast(e.message, 'err'); }
  };

  return html`<section class="view">
    <header class="view-head"><div><p class="kicker">${config.clinic}</p><h1>Ajustes</h1></div></header>

    <section class="panel">
      <h2>Reservas desde la web</h2>
      <label class="switch"><input type="checkbox" checked=${s.booking_open} onChange=${(e) => up({ booking_open: e.target.checked })} /> <span>${s.booking_open ? 'Abiertas: los pacientes pueden pedir cita' : 'Cerradas: la página de reserva muestra solo el teléfono'}</span></label>
      <p class="hint">Cada solicitud entra como pendiente y no ocupa a nadie más ese hueco hasta que la confirmas o la rechazas.</p>
      <label for="st-link">Enlace de reserva para pacientes</label>
      <div class="copyrow"><input id="st-link" readonly value=${bookingUrl} onFocus=${(e) => e.target.select()} /><button class="btn" onClick=${copy}><${Icon} name="link" size=${18} /> Copiar</button><a class="btn" href="reservar.html" target="_blank" rel="noopener">Abrir</a></div>
    </section>

    <section class="panel">
      <h2>Horario de consulta</h2>
      <${HoursEditor} hours=${s.hours} onChange=${(hours) => up({ hours })} />
      <div class="grid3">
        <div><label for="st-step">Un hueco cada</label><select id="st-step" value=${s.slot_step} onChange=${(e) => up({ slot_step: +e.target.value })}>${[15, 20, 30, 45, 60].map((n) => html`<option value=${n}>${n} minutos</option>`)}</select></div>
        <div><label for="st-notice">Antelación mínima</label><select id="st-notice" value=${s.min_notice_h} onChange=${(e) => up({ min_notice_h: +e.target.value })}>${[[0, 'Sin mínimo'], [2, '2 horas'], [6, '6 horas'], [12, '12 horas'], [24, '1 día'], [48, '2 días']].map(([n, t]) => html`<option value=${n}>${t}</option>`)}</select></div>
        <div><label for="st-max">Se puede reservar hasta</label><select id="st-max" value=${s.max_days} onChange=${(e) => up({ max_days: +e.target.value })}>${[[14, '2 semanas vista'], [30, '1 mes vista'], [45, '6 semanas vista'], [60, '2 meses vista'], [90, '3 meses vista']].map(([n, t]) => html`<option value=${n}>${t}</option>`)}</select></div>
      </div>
      <button class="btn primary" onClick=${saveSettings}>Guardar reservas y horario</button>
    </section>

    <section class="panel">
      <h2>Servicios</h2>
      <p class="hint">Lo que el paciente puede elegir al reservar. La duración decide cuánto ocupa en la agenda.</p>
      ${data.services.map((x) => html`<${ServiceRow} key=${x.id} s=${x} />`)}
      ${addSvc ? html`<${ServiceRow} s=${{ sort: data.services.length + 1 }} onDone=${() => setAddSvc(false)} />` : html`<button class="btn" onClick=${() => setAddSvc(true)}><${Icon} name="plus" size=${18} /> Añadir servicio</button>`}
    </section>

    <section class="panel">
      <h2>Ausencias</h2>
      <p class="hint">Vacaciones, formación o días sueltos. Esos días no se ofrecen huecos en la web.</p>
      <ul class="blocks">${data.blocks.map((b) => html`<li key=${b.id}><span><strong>${fmtDay(parts(b.starts_at).date, 'short')} → ${fmtDay(parts(new Date(new Date(b.ends_at).getTime() - 1)).date, 'short')}</strong>${b.reason ? ` · ${b.reason}` : ''}</span><button class="icon-btn" aria-label="Quitar ausencia" onClick=${() => run(() => api.deleteBlock(b.id), 'Ausencia quitada')}><${Icon} name="trash" size=${18} /></button></li>`)}</ul>
      <form class="blockform" onSubmit=${addBlock}>
        <div><label for="bk-from">Desde</label><input id="bk-from" type="date" required value=${blk.from} onChange=${(e) => setBlk({ ...blk, from: e.target.value, to: e.target.value > blk.to ? e.target.value : blk.to })} /></div>
        <div><label for="bk-to">Hasta</label><input id="bk-to" type="date" required value=${blk.to} onChange=${(e) => setBlk({ ...blk, to: e.target.value })} /></div>
        <div class="grow"><label for="bk-why">Motivo (opcional)</label><input id="bk-why" maxlength="80" value=${blk.reason} onInput=${(e) => setBlk({ ...blk, reason: e.target.value })} /></div>
        <button class="btn">Añadir</button>
      </form>
    </section>

    <section class="panel">
      <h2>Avisos de nuevas solicitudes</h2>
      ${perm === 'granted'
        ? html`<p><${Icon} name="bell" size=${18} /> Activados en este dispositivo. <button class="link" onClick=${async () => { await disablePush(); toast('Avisos push desactivados en este dispositivo'); }}>Desactivar</button></p>`
        : html`<button class="btn primary" onClick=${turnOn}><${Icon} name="bell" size=${18} /> Activar avisos en este dispositivo</button>`}
      <p class="hint">${demo || !config.vapidPublicKey
        ? 'Ahora mismo los avisos solo saltan con la app abierta. Para recibirlos con la app cerrada hay que completar el paso «Avisos» de la guía de instalación.'
        : 'En iPhone, primero añade la app a la pantalla de inicio (Compartir → Añadir a pantalla de inicio).'}</p>
    </section>

    <section class="panel">
      <h2>Sesión</h2>
      ${demo
        ? html`<p>Estás en <strong>modo demo</strong>: los datos son de ejemplo y se guardan solo en este navegador.</p>
            <${ConfirmButton} label="Restaurar los datos de ejemplo" className="btn" onConfirm=${() => { api.reset(); setS(null); bump(); toast('Datos de ejemplo restaurados'); }} />`
        : html`<p class="muted">${user && user.email}</p><button class="btn" onClick=${() => api.signOut()}>Cerrar sesión</button>`}
    </section>
  </section>`;
}

// ============================================================================
// Estructura
// ============================================================================
const TABS = [['agenda', 'Agenda', 'calendar'], ['solicitudes', 'Solicitudes', 'inbox'], ['pacientes', 'Pacientes', 'users'], ['ajustes', 'Ajustes', 'settings']];

function Shell({ user }) {
  const route = useRoute();
  const [sheet, setSheet] = useState(null);
  const [form, setForm] = useState(null);
  const { data: pending } = useData(() => api.listPending());

  useEffect(() => api.subscribe((e) => {
    bump();
    if (e && e.eventType === 'INSERT' && e.new && e.new.source === 'web') {
      toast('Nueva solicitud de cita desde la web');
      localNotify('Nueva solicitud de cita', 'Ábrela para confirmarla o rechazarla.');
    }
  }), []);

  const openAppt = (a) => setSheet(a);
  const newAppt = (initial) => setForm(initial || {});
  const view = route.name === 'solicitudes' ? html`<${Requests} openAppt=${openAppt} />`
    : route.name === 'pacientes' ? (route.id ? html`<${PatientDetail} id=${route.id} openAppt=${openAppt} newAppt=${newAppt} />` : html`<${Patients} />`)
    : route.name === 'ajustes' ? html`<${Settings} user=${user} />`
    : html`<${Agenda} openAppt=${openAppt} newAppt=${newAppt} />`;

  return html`<div class="shell">
    <nav class="nav" aria-label="Secciones">
      <a class="nav-brand" href="#/agenda"><${Logo} /><span>GoActive<small>Gestión</small></span></a>
      ${TABS.map(([id, label, icon]) => html`<a key=${id} href=${'#/' + id} class=${'nav-link' + (route.name === id ? ' on' : '')} aria-current=${route.name === id ? 'page' : null}>
        <${Icon} name=${icon} /><span>${label}</span>
        ${id === 'solicitudes' && pending && pending.length > 0 && html`<b class="badge" aria-label=${`${pending.length} pendientes`}>${pending.length}</b>`}
      </a>`)}
    </nav>
    <main class="main">
      ${demo && html`<p class="demo-bar">Modo demo · datos de ejemplo guardados en este navegador</p>`}
      ${view}
    </main>
    ${sheet && html`<${AppointmentSheet} appt=${sheet} onClose=${() => setSheet(null)} onEdit=${() => { setForm(sheet); setSheet(null); }} />`}
    ${form && html`<${AppointmentForm} initial=${form} onClose=${() => setForm(null)} />`}
  </div>`;
}

function App() {
  const [session, setSession] = useState(undefined);
  const [staff, setStaff] = useState(true);
  useEffect(() => {
    api.session().then(setSession);
    const sub = api.onAuth(setSession);
    return () => sub && sub.data && sub.data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (session) api.isStaff().then(setStaff).catch(() => setStaff(false)); }, [session && session.user && session.user.id]);

  if (session === undefined) return html`<div class="boot"><${Logo} size=${72} /></div>`;
  if (!session) return html`<${Login} /><${Toasts} />`;
  if (!staff) return html`<main class="login"><div class="login-card"><${Logo} size=${56} /><h1>Sin acceso</h1><p class="muted">Esta cuenta no tiene permiso para ver la agenda.</p><button class="btn block" onClick=${() => api.signOut()}>Cerrar sesión</button></div></main>`;
  return html`<${Shell} user=${session.user} /><${Toasts} />`;
}

registerSW();
render(html`<${App} />`, document.getElementById('app'));

// Página pública de reserva: servicio → día → hora → datos. La solicitud queda pendiente de confirmar.
import { render } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import { api, config, demo } from './data.js';
import { html, useData, Icon, Logo } from './ui.js';
import { today, addDays, dow, fmtDay } from './time.js';

const telHref = 'tel:+34' + String(config.phone || '').replace(/[^0-9]/g, '');

function Closed({ text }) {
  return html`<div class="bk-card">
    <h2>${text}</h2>
    <p>Llámanos y te damos cita:</p>
    <a class="btn primary big" href=${telHref}><${Icon} name="phone" size=${20} /> ${config.phone}</a>
  </div>`;
}

function Book() {
  const { data: info, error } = useData(() => api.publicInfo());
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [f, setF] = useState({ name: '', phone: '', email: '', note: '', consent: false, hp: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const formRef = useRef(null);

  useEffect(() => { if (info && info.services.length === 1) setServiceId(info.services[0].id); }, [info]);
  const { data: slots, loading: loadingSlots } = useData(() => (serviceId && date ? api.publicSlots(serviceId, date) : Promise.resolve(null)), [serviceId, date]);
  useEffect(() => { if (time && formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [time]);

  if (error) return html`<${Closed} text="Ahora mismo no podemos mostrar los huecos." />`;
  if (!info) return html`<p class="muted center">Cargando…</p>`;
  if (!info.open || !info.services.length) return html`<${Closed} text="La reserva online no está disponible en este momento." />`;

  const service = info.services.find((s) => s.id === serviceId);
  const days = Array.from({ length: info.max_days + 1 }, (_, i) => addDays(today(), i));
  const up = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api.publicRequest({ service_id: serviceId, date, time, ...f });
      setSent(true);
      window.scrollTo(0, 0);
    } catch (ex) {
      setErr(ex.message || 'No se ha podido enviar. Inténtalo otra vez o llámanos.');
      if (/hueco/i.test(ex.message || '')) setTime('');
    }
    setBusy(false);
  };

  if (sent) return html`<div class="bk-card ok" role="status">
    <span class="bk-ok"><${Icon} name="check" size=${30} /></span>
    <h2>${demo ? 'Así quedaría tu solicitud' : 'Solicitud enviada'}</h2>
    <p class="bk-sum">${service.name}<br /><strong>${fmtDay(date)} · ${time}</strong></p>
    ${demo
      ? html`<p class="warn"><strong>Esto es una demostración:</strong> la solicitud no se ha enviado a la clínica. Para pedir cita de verdad, llama al <a href=${telHref}>${config.phone}</a>.</p>`
      : html`<p>Todavía no está confirmada. Te escribiremos o llamaremos al <strong>${f.phone}</strong> para confirmarla.</p>
    <p class="muted">¿Necesitas cambiar algo? Llámanos al <a href=${telHref}>${config.phone}</a>.</p>`}
  </div>`;

  return html`<div class="bk-steps">
    <section class="bk-step">
      <h2><span class="bk-n">1</span> ¿Qué necesitas?</h2>
      <div class="bk-services">
        ${info.services.map((s) => html`<button key=${s.id} type="button" class=${'bk-service' + (s.id === serviceId ? ' on' : '')} aria-pressed=${s.id === serviceId} onClick=${() => { setServiceId(s.id); setTime(''); }}>
          <strong>${s.name}</strong>
          <span>${s.duration_min} min${s.price != null ? ` · ${Number(s.price).toLocaleString('es-ES')} €` : ''}</span>
        </button>`)}
      </div>
    </section>

    ${service && html`<section class="bk-step">
      <h2><span class="bk-n">2</span> Elige el día</h2>
      <div class="bk-days" role="group" aria-label="Días disponibles">
        ${days.map((d) => {
          const open = info.open_days.includes(dow(d));
          return html`<button key=${d} type="button" disabled=${!open} class=${'bk-day' + (d === date ? ' on' : '')} aria-pressed=${d === date} aria-label=${fmtDay(d) + (open ? '' : ', cerrado')} onClick=${() => { setDate(d); setTime(''); }}>
            <span>${fmtDay(d, 'wd')}</span><strong>${+d.slice(8)}</strong><small>${fmtDay(d, 'short').split(' ').pop()}</small>
          </button>`;
        })}
      </div>
    </section>`}

    ${service && date && html`<section class="bk-step">
      <h2><span class="bk-n">3</span> Elige la hora <small>${fmtDay(date)}</small></h2>
      ${loadingSlots && !slots ? html`<p class="muted">Buscando huecos…</p>` : html`<div class="slots">
        ${(slots || []).map((t) => html`<button key=${t} type="button" class=${'slot' + (t === time ? ' on' : '')} aria-pressed=${t === time} onClick=${() => setTime(t)}>${t}</button>`)}
        ${slots && !slots.length && html`<p class="muted">No quedan huecos ese día. Prueba con otro.</p>`}
      </div>`}
    </section>`}

    ${service && date && time && html`<section class="bk-step" ref=${formRef}>
      <h2><span class="bk-n">4</span> Tus datos</h2>
      <form class="form" onSubmit=${submit}>
        <p class="bk-sum">${service.name} · <strong>${fmtDay(date)} a las ${time}</strong></p>
        <div><label for="bk-name">Nombre y apellidos</label><input id="bk-name" required minlength="2" maxlength="80" autocomplete="name" value=${f.name} onInput=${up('name')} /></div>
        <div class="grid2">
          <div><label for="bk-phone">Teléfono</label><input id="bk-phone" type="tel" inputmode="tel" required autocomplete="tel" value=${f.phone} onInput=${up('phone')} /></div>
          <div><label for="bk-email">Correo (opcional)</label><input id="bk-email" type="email" autocomplete="email" value=${f.email} onInput=${up('email')} /></div>
        </div>
        <div><label for="bk-note">Comentario (opcional)</label>
          <input id="bk-note" maxlength="300" value=${f.note} onInput=${up('note')} />
          <p class="hint">No hace falta que cuentes aquí tu lesión: lo vemos en consulta.</p></div>
        <div class="hp" aria-hidden="true"><label for="bk-web">No rellenes este campo</label><input id="bk-web" tabindex="-1" autocomplete="off" value=${f.hp} onInput=${up('hp')} /></div>
        <label class="check top"><input type="checkbox" required checked=${f.consent} onChange=${up('consent')} />
          <span>Acepto que ${config.clinic} use mi nombre y teléfono para gestionar esta cita.</span></label>
        ${err && html`<p class="form-error" role="alert">${err}</p>`}
        <button class="btn primary block big" disabled=${busy}>${busy ? 'Enviando…' : 'Pedir cita'}</button>
        <p class="hint center">La cita queda pendiente hasta que te la confirmemos.</p>
      </form>
    </section>`}
  </div>`;
}

function Page() {
  return html`<div class="bk">
    ${config.siteUrl && html`<a class="back" href=${config.siteUrl}><${Icon} name="left" size=${18} /> Volver a la web</a>`}
    <header class="bk-head">
      <${Logo} size=${44} />
      <div><p class="kicker">Fisioterapia & Movimiento</p><h1>Pide tu cita</h1></div>
    </header>
    ${demo && html`<p class="demo-bar">Demostración · las reservas online aún no están activas. Para pedir cita, llama al ${config.phone}</p>`}
    <${Book} />
    <footer class="bk-foot">
      <p><strong>${config.clinic}</strong></p>
      <p>${config.address}</p>
      <p><a href=${telHref}>${config.phone}</a></p>
    </footer>
  </div>`;
}

render(html`<${Page} />`, document.getElementById('app'));

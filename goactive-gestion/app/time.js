// Fechas y huecos. Todo se calcula en la hora de la clínica (Canarias), esté donde esté el dispositivo.
export const TZ = 'Atlantic/Canary';

const dtf = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Fecha y hora de la clínica para un instante: { date: 'YYYY-MM-DD', time: 'HH:MM' } */
export function parts(d) {
  const o = {};
  for (const p of dtf.formatToParts(new Date(d))) o[p.type] = p.value;
  return { date: `${o.year}-${o.month}-${o.day}`, time: `${o.hour}:${o.minute}` };
}

/** Instante (Date) que corresponde a una fecha y hora de la clínica. */
export function toUtc(date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const p = parts(guess);
  const [py, pm, pd] = p.date.split('-').map(Number);
  const [ph, pmi] = p.time.split(':').map(Number);
  return new Date(guess - (Date.UTC(py, pm - 1, pd, ph, pmi) - guess));
}

export const today = () => parts(Date.now()).date;
export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export const dow = (date) => new Date(date + 'T12:00:00Z').getUTCDay();
export const mondayOf = (date) => addDays(date, -((dow(date) + 6) % 7));
export const addMin = (time, n) => {
  const [h, m] = time.split(':').map(Number);
  const t = h * 60 + m + n;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
const mins = (time) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };

const fmt = (opts) => new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', ...opts });
const F = {
  long: fmt({ weekday: 'long', day: 'numeric', month: 'long' }),
  short: fmt({ weekday: 'short', day: 'numeric', month: 'short' }),
  wd: fmt({ weekday: 'short' }),
  month: fmt({ month: 'long', year: 'numeric' })
};
/** Texto de una fecha 'YYYY-MM-DD'. kind: long | short | wd | month */
export const fmtDay = (date, kind = 'long') => { const t = F[kind].format(new Date(date + 'T12:00:00Z')).replace('.', ''); return t[0].toUpperCase() + t.slice(1); };
export const fmtWhen = (iso) => { const p = parts(iso); return `${fmtDay(p.date, 'short')} · ${p.time}`; };

export const WEEKDAYS = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [0, 'Domingo']];
export const BUSY = ['pending', 'confirmed', 'done'];

/**
 * Horas de inicio libres ('HH:MM') de un día para una duración dada.
 * publicRules aplica la antelación mínima y el máximo de días, como hace la web.
 */
export function freeSlots({ date, duration, settings, appts = [], blocks = [], publicRules = false, ignoreId = null }) {
  const out = [];
  const ranges = (settings.hours || {})[dow(date)] || [];
  const now = Date.now();
  if (publicRules) {
    if (!settings.booking_open) return out;
    if (date < today() || date > addDays(today(), settings.max_days)) return out;
  }
  const busy = [
    ...appts.filter((a) => BUSY.includes(a.status) && a.id !== ignoreId),
    ...blocks
  ].map((x) => [new Date(x.starts_at).getTime(), new Date(x.ends_at).getTime()]);
  for (const [from, to] of ranges) {
    for (let t = from; mins(t) + duration <= mins(to); t = addMin(t, settings.slot_step)) {
      const st = toUtc(date, t).getTime();
      const en = st + duration * 60000;
      if (publicRules && st < now + settings.min_notice_h * 3600000) continue;
      if (busy.some(([b0, b1]) => b0 < en && b1 > st)) continue;
      out.push(t);
    }
  }
  return out;
}

/** Teléfono para enlaces wa.me: los números españoles de 9 cifras llevan el 34 delante. */
export const waNumber = (phone) => {
  const d = String(phone || '').replace(/[^0-9]/g, '');
  return d.length === 9 ? '34' + d : d;
};

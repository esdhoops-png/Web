// Capa de datos. Dos motores con la misma interfaz:
//  - Supabase, cuando config.js tiene la URL y la clave.
//  - Demo, guardado en este navegador, para probar la app sin crear nada.
import { today, addDays, toUtc, parts, freeSlots, BUSY } from './time.js';

export const config = window.GA_CONFIG || {};
export const configured = !!(config.supabaseUrl && config.supabaseAnonKey);
export const demo = !configured;

const fail = (res) => { if (res.error) throw new Error(res.error.message); return res.data; };
const cleanPhone = (p) => String(p || '').replace(/[^0-9+]/g, '') || null;
const iso = (d) => new Date(d).toISOString();

// ----------------------------------------------------------------------------
// Supabase
// ----------------------------------------------------------------------------
function supabaseApi() {
  const sb = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'goactive-gestion-auth' }
  });
  const APPT = '*, patient:patients(*), service:services(*)';
  const ensurePatient = async (p) => {
    const phone = cleanPhone(p.phone);
    if (phone) {
      const found = fail(await sb.from('patients').select('id').eq('phone', phone).maybeSingle());
      if (found) return found.id;
    }
    return fail(await sb.from('patients').insert({ name: p.name.trim(), phone, email: p.email || null }).select('id').single()).id;
  };
  return {
    sb,
    async session() { return (await sb.auth.getSession()).data.session; },
    onAuth(cb) { return sb.auth.onAuthStateChange((_e, s) => cb(s)); },
    async signIn(email, password) { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw new Error('Correo o contraseña incorrectos.'); },
    async signOut() { await sb.auth.signOut(); },
    async isStaff() { return !!fail(await sb.rpc('is_staff')); },

    async getSettings() { return fail(await sb.from('settings').select('*').eq('id', 1).single()); },
    async saveSettings(s) {
      const { hours, slot_step, min_notice_h, max_days, booking_open } = s;
      fail(await sb.from('settings').update({ hours, slot_step, min_notice_h, max_days, booking_open, updated_at: iso(Date.now()) }).eq('id', 1));
    },
    async listServices() { return fail(await sb.from('services').select('*').order('sort').order('name')); },
    async saveService(s) {
      const row = { name: s.name.trim(), duration_min: +s.duration_min, price: s.price === '' || s.price == null ? null : +s.price, active: s.active !== false, sort: +s.sort || 0 };
      fail(s.id ? await sb.from('services').update(row).eq('id', s.id) : await sb.from('services').insert(row));
    },
    async deleteService(id) { fail(await sb.from('services').delete().eq('id', id)); },

    async listAppointments(from, to) { return fail(await sb.from('appointments').select(APPT).gte('starts_at', iso(from)).lt('starts_at', iso(to)).order('starts_at')); },
    async listPending() { return fail(await sb.from('appointments').select(APPT).eq('status', 'pending').order('starts_at')); },
    async saveAppointment(a) {
      const patient_id = a.patient_id || await ensurePatient(a.patient);
      const row = { patient_id, service_id: a.service_id || null, starts_at: iso(a.starts_at), ends_at: iso(a.ends_at), status: a.status || 'confirmed', note: a.note || null };
      fail(a.id ? await sb.from('appointments').update(row).eq('id', a.id) : await sb.from('appointments').insert({ ...row, source: 'manual' }));
    },
    async setStatus(id, status) { fail(await sb.from('appointments').update({ status }).eq('id', id)); },
    async deleteAppointment(id) { fail(await sb.from('appointments').delete().eq('id', id)); },

    async listPatients(q) {
      let query = sb.from('patients').select('*').order('name').limit(200);
      const term = (q || '').trim().replace(/[%,()]/g, '');
      if (term) query = query.or(`name.ilike.%${term}%,phone.ilike.%${term}%`);
      return fail(await query);
    },
    async getPatient(id) {
      const patient = fail(await sb.from('patients').select('*').eq('id', id).single());
      patient.appointments = fail(await sb.from('appointments').select('*, service:services(*)').eq('patient_id', id).order('starts_at', { ascending: false }));
      return patient;
    },
    async savePatient(p) {
      const row = { name: p.name.trim(), phone: cleanPhone(p.phone), email: p.email || null, notes: p.notes || null };
      const res = p.id ? await sb.from('patients').update(row).eq('id', p.id).select('id').single() : await sb.from('patients').insert(row).select('id').single();
      if (res.error && res.error.code === '23505') throw new Error('Ya hay un paciente con ese teléfono.');
      return fail(res).id;
    },
    async deletePatient(id) { fail(await sb.from('patients').delete().eq('id', id)); },

    async listBlocks(from, to) { return fail(await sb.from('blocks').select('*').lt('starts_at', iso(to)).gt('ends_at', iso(from)).order('starts_at')); },
    async saveBlock(b) { fail(await sb.from('blocks').insert({ starts_at: iso(b.starts_at), ends_at: iso(b.ends_at), reason: b.reason || null })); },
    async deleteBlock(id) { fail(await sb.from('blocks').delete().eq('id', id)); },

    subscribe(cb) {
      const ch = sb.channel('appointments').on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, (e) => cb(e)).subscribe();
      return () => sb.removeChannel(ch);
    },
    async savePush(sub) {
      const j = sub.toJSON();
      const user = (await sb.auth.getUser()).data.user;
      fail(await sb.from('push_subscriptions').upsert({ user_id: user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: navigator.userAgent.slice(0, 200) }, { onConflict: 'endpoint' }));
    },
    async removePush(endpoint) { await sb.from('push_subscriptions').delete().eq('endpoint', endpoint); },

    async publicInfo() { return fail(await sb.rpc('public_info')); },
    async publicSlots(serviceId, date) { return fail(await sb.rpc('public_slots', { p_service: serviceId, p_day: date })).map((t) => parts(t).time); },
    async publicRequest(r) {
      fail(await sb.rpc('public_request', { p_service: r.service_id, p_start: iso(toUtc(r.date, r.time)), p_name: r.name, p_phone: r.phone, p_email: r.email || null, p_note: r.note || null, p_consent: !!r.consent, p_hp: r.hp || null }));
    }
  };
}

// ----------------------------------------------------------------------------
// Demo (localStorage)
// ----------------------------------------------------------------------------
function demoApi() {
  const KEY = 'goactive-gestion-demo-v1';
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
  const listeners = new Set();
  let mem = null;

  const seed = () => {
    const t = today();
    const s1 = uid(), s2 = uid();
    const P = ['Paciente de ejemplo A', 'Paciente de ejemplo B', 'Paciente de ejemplo C', 'Paciente de ejemplo D'].map((name, i) => ({ id: uid(), name, phone: `60000000${i + 1}`, email: null, notes: null, created_at: iso(Date.now()) }));
    const A = (p, s, day, time, dur, status, source = 'manual', note = null) => ({ id: uid(), patient_id: P[p].id, service_id: s, starts_at: iso(toUtc(addDays(t, day), time)), ends_at: iso(toUtc(addDays(t, day), time).getTime() + dur * 60000), status, source, note, created_at: iso(Date.now()) });
    return {
      settings: { id: 1, tz: 'Atlantic/Canary', slot_step: 30, min_notice_h: 12, max_days: 45, booking_open: true,
        hours: Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, [['09:00', '13:00'], ['16:00', '20:00']]])) },
      services: [
        { id: s1, name: 'Sesión de fisioterapia', duration_min: 60, price: null, active: true, sort: 1 },
        { id: s2, name: 'Primera valoración', duration_min: 45, price: null, active: true, sort: 2 }
      ],
      patients: P,
      appointments: [A(0, s1, 0, '09:00', 60, 'confirmed'), A(1, s2, 0, '11:00', 45, 'confirmed'), A(2, s1, 0, '17:00', 60, 'confirmed'),
        A(3, s1, 1, '10:00', 60, 'pending', 'web', 'Prefiero por la mañana'), A(1, s1, 2, '16:30', 60, 'pending', 'web'), A(0, s1, -3, '09:00', 60, 'done')],
      blocks: []
    };
  };
  const db = () => {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY)); } catch { mem = null; }
    if (!mem) { mem = seed(); save(); }
    return mem;
  };
  function save(evt) {
    try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* sin almacenamiento: se queda en memoria */ }
    if (evt) listeners.forEach((f) => f(evt));
  }
  const join = (a) => ({ ...a, patient: db().patients.find((p) => p.id === a.patient_id), service: db().services.find((s) => s.id === a.service_id) || null });
  const byStart = (a, b) => a.starts_at.localeCompare(b.starts_at);
  const ensurePatient = (p) => {
    const phone = cleanPhone(p.phone);
    let found = phone && db().patients.find((x) => x.phone === phone);
    if (!found) { found = { id: uid(), name: p.name.trim(), phone, email: p.email || null, notes: null, created_at: iso(Date.now()) }; db().patients.push(found); }
    return found.id;
  };

  return {
    async session() { return { user: { email: 'demo' } }; },
    onAuth() { return { data: { subscription: { unsubscribe() {} } } }; },
    async signIn() {}, async signOut() {}, async isStaff() { return true; },
    reset() { mem = seed(); save({}); },

    async getSettings() { return structuredClone(db().settings); },
    async saveSettings(s) { Object.assign(db().settings, s); save({}); },
    async listServices() { return [...db().services].sort((a, b) => a.sort - b.sort); },
    async saveService(s) {
      const row = { name: s.name.trim(), duration_min: +s.duration_min, price: s.price === '' || s.price == null ? null : +s.price, active: s.active !== false, sort: +s.sort || 0 };
      const cur = db().services.find((x) => x.id === s.id);
      if (cur) Object.assign(cur, row); else db().services.push({ id: uid(), ...row });
      save({});
    },
    async deleteService(id) { mem.services = db().services.filter((x) => x.id !== id); save({}); },

    async listAppointments(from, to) { return db().appointments.filter((a) => a.starts_at >= iso(from) && a.starts_at < iso(to)).sort(byStart).map(join); },
    async listPending() { return db().appointments.filter((a) => a.status === 'pending').sort(byStart).map(join); },
    async saveAppointment(a) {
      const patient_id = a.patient_id || ensurePatient(a.patient);
      const row = { patient_id, service_id: a.service_id || null, starts_at: iso(a.starts_at), ends_at: iso(a.ends_at), status: a.status || 'confirmed', note: a.note || null };
      const cur = db().appointments.find((x) => x.id === a.id);
      if (cur) Object.assign(cur, row); else db().appointments.push({ id: uid(), source: 'manual', created_at: iso(Date.now()), ...row });
      save({});
    },
    async setStatus(id, status) { db().appointments.find((x) => x.id === id).status = status; save({}); },
    async deleteAppointment(id) { mem.appointments = db().appointments.filter((x) => x.id !== id); save({}); },

    async listPatients(q) {
      const term = (q || '').trim().toLowerCase();
      return db().patients.filter((p) => !term || p.name.toLowerCase().includes(term) || (p.phone || '').includes(term)).sort((a, b) => a.name.localeCompare(b.name));
    },
    async getPatient(id) {
      const p = db().patients.find((x) => x.id === id);
      if (!p) throw new Error('Paciente no encontrado.');
      return { ...p, appointments: db().appointments.filter((a) => a.patient_id === id).sort(byStart).reverse().map(join) };
    },
    async savePatient(p) {
      const row = { name: p.name.trim(), phone: cleanPhone(p.phone), email: p.email || null, notes: p.notes || null };
      if (row.phone && db().patients.some((x) => x.phone === row.phone && x.id !== p.id)) throw new Error('Ya hay un paciente con ese teléfono.');
      const cur = db().patients.find((x) => x.id === p.id);
      if (cur) { Object.assign(cur, row); save({}); return cur.id; }
      const id = uid(); db().patients.push({ id, created_at: iso(Date.now()), ...row }); save({}); return id;
    },
    async deletePatient(id) { mem.patients = db().patients.filter((x) => x.id !== id); mem.appointments = mem.appointments.filter((a) => a.patient_id !== id); save({}); },

    async listBlocks(from, to) { return db().blocks.filter((b) => b.starts_at < iso(to) && b.ends_at > iso(from)).sort(byStart); },
    async saveBlock(b) { db().blocks.push({ id: uid(), starts_at: iso(b.starts_at), ends_at: iso(b.ends_at), reason: b.reason || null }); save({}); },
    async deleteBlock(id) { mem.blocks = db().blocks.filter((x) => x.id !== id); save({}); },

    subscribe(cb) {
      listeners.add(cb);
      // Otra pestaña (por ejemplo la página de reserva) ha cambiado los datos.
      const onStorage = (e) => { if (e.key === KEY) { mem = null; cb({ eventType: 'INSERT', new: { source: 'web' }, external: true }); } };
      window.addEventListener('storage', onStorage);
      return () => { listeners.delete(cb); window.removeEventListener('storage', onStorage); };
    },
    async savePush() {}, async removePush() {},

    async publicInfo() {
      const s = db().settings;
      return { open: s.booking_open, max_days: s.max_days, tz: s.tz, open_days: Object.keys(s.hours).filter((k) => s.hours[k].length).map(Number), services: db().services.filter((x) => x.active).sort((a, b) => a.sort - b.sort) };
    },
    async publicSlots(serviceId, date) {
      const svc = db().services.find((x) => x.id === serviceId && x.active);
      if (!svc) return [];
      return freeSlots({ date, duration: svc.duration_min, settings: db().settings, appts: db().appointments, blocks: db().blocks, publicRules: true });
    },
    async publicRequest(r) {
      if (r.hp) return;
      if (!r.consent) throw new Error('Tienes que aceptar el tratamiento de tus datos para pedir cita.');
      if ((r.name || '').trim().length < 2) throw new Error('Escribe tu nombre y apellidos.');
      if (!/^\+?[0-9]{9,15}$/.test(cleanPhone(r.phone) || '')) throw new Error('Escribe un teléfono válido.');
      const svc = db().services.find((x) => x.id === r.service_id && x.active);
      if (!svc) throw new Error('Ese servicio ya no está disponible.');
      if (!(await this.publicSlots(r.service_id, r.date)).includes(r.time)) throw new Error('Ese hueco acaba de ocuparse. Elige otra hora.');
      const patient_id = ensurePatient(r);
      const st = toUtc(r.date, r.time);
      db().appointments.push({ id: uid(), patient_id, service_id: svc.id, starts_at: iso(st), ends_at: iso(st.getTime() + svc.duration_min * 60000), status: 'pending', source: 'web', note: r.note || null, created_at: iso(Date.now()) });
      save({ eventType: 'INSERT', new: { source: 'web' } });
    }
  };
}

export const api = configured ? supabaseApi() : demoApi();
export { BUSY };

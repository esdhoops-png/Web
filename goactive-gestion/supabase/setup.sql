-- ============================================================================
-- GoActive Gestión — base de datos (Supabase / Postgres)
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar solo una vez.
-- ============================================================================
create extension if not exists pgcrypto;
create extension if not exists pg_net;

-- ---------- esquema privado (no expuesto por la API) ----------
create schema if not exists private;
create table private.settings (key text primary key, value text not null);
-- Para los avisos push (ver README):
--   insert into private.settings values ('push_url', 'https://XXXX.supabase.co/functions/v1/send-push'), ('push_secret', '...');

-- ---------- personal con acceso ----------
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

-- El primer usuario que se crea es el dueño. Los siguientes no entran solos.
create or replace function private.first_user_is_staff() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.staff) then
    insert into public.staff (user_id, email) values (new.id, new.email);
  end if;
  return new;
end $$;
create trigger first_user_is_staff after insert on auth.users
  for each row execute function private.first_user_is_staff();

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

-- ---------- ajustes (una sola fila) ----------
create table public.settings (
  id int primary key default 1 check (id = 1),
  tz text not null default 'Atlantic/Canary',
  -- Horario por día de la semana (0 = domingo … 6 = sábado): lista de tramos [inicio, fin]
  hours jsonb not null default '{"1":[["09:00","13:00"],["16:00","20:00"]],"2":[["09:00","13:00"],["16:00","20:00"]],"3":[["09:00","13:00"],["16:00","20:00"]],"4":[["09:00","13:00"],["16:00","20:00"]],"5":[["09:00","13:00"],["16:00","20:00"]]}',
  slot_step int not null default 30 check (slot_step between 5 and 240),
  min_notice_h int not null default 12 check (min_notice_h between 0 and 720),
  max_days int not null default 45 check (max_days between 1 and 365),
  -- Las reservas online empiezan cerradas: se abren desde Ajustes cuando el horario esté revisado.
  booking_open boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  duration_min int not null check (duration_min between 5 and 480),
  price numeric(8,2),
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
insert into public.services (name, duration_min, sort) values ('Sesión de fisioterapia', 60, 1);

-- Solo datos de contacto. Las notas son administrativas: aquí no va historia clínica.
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now()
);
create unique index patients_phone_key on public.patients (phone) where phone is not null;

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'done', 'no_show')),
  source text not null default 'manual' check (source in ('manual', 'web')),
  note text,
  created_at timestamptz not null default now()
);
create index appointments_starts_idx on public.appointments (starts_at);
create index appointments_patient_idx on public.appointments (patient_id);

-- Ausencias: vacaciones, formación, huecos que no se ofrecen.
create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  reason text,
  created_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

-- ---------- permisos: solo el personal ve y toca los datos ----------
alter table public.staff enable row level security;
alter table public.settings enable row level security;
alter table public.services enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.blocks enable row level security;
alter table public.push_subscriptions enable row level security;

create policy "personal" on public.staff for select to authenticated using (public.is_staff());
create policy "personal" on public.settings for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "personal" on public.services for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "personal" on public.patients for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "personal" on public.appointments for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "personal" on public.blocks for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "mis avisos" on public.push_subscriptions for all to authenticated
  using (public.is_staff() and user_id = auth.uid()) with check (public.is_staff() and user_id = auth.uid());

-- La web pública (rol anon) no tiene acceso directo a ninguna tabla.
revoke all on public.staff, public.settings, public.services, public.patients, public.appointments, public.blocks, public.push_subscriptions from anon;
grant select, insert, update, delete on public.settings, public.services, public.patients, public.appointments, public.blocks, public.push_subscriptions to authenticated;
grant select on public.staff to authenticated;

-- ============================================================================
-- Reserva pública: la web NO lee tablas. Solo puede llamar a estas tres funciones.
-- ============================================================================

-- Qué se puede reservar (sin datos de pacientes ni de la agenda).
create or replace function public.public_info() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'open', s.booking_open,
    'max_days', s.max_days,
    'tz', s.tz,
    'open_days', (select coalesce(jsonb_agg(k::int), '[]'::jsonb) from jsonb_object_keys(s.hours) k where jsonb_array_length(s.hours -> k) > 0),
    'services', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'name', v.name, 'duration_min', v.duration_min, 'price', v.price) order by v.sort, v.name), '[]'::jsonb)
                 from services v where v.active)
  ) from settings s where s.id = 1;
$$;

-- Huecos libres de un día para un servicio.
create or replace function public.public_slots(p_service uuid, p_day date) returns setof timestamptz
language plpgsql stable security definer set search_path = public as $$
declare
  s settings%rowtype;
  dur int;
  r jsonb;
  t timestamp;
  t_end timestamp;
  st timestamptz;
  en timestamptz;
  today date;
begin
  select * into s from settings where id = 1;
  if not s.booking_open then return; end if;
  select duration_min into dur from services where id = p_service and active;
  if dur is null then return; end if;
  today := (now() at time zone s.tz)::date;
  if p_day < today or p_day > today + s.max_days then return; end if;

  for r in select * from jsonb_array_elements(coalesce(s.hours -> (extract(dow from p_day)::int)::text, '[]'::jsonb)) loop
    t := p_day + (r ->> 0)::time;
    t_end := p_day + (r ->> 1)::time;
    while t + make_interval(mins => dur) <= t_end loop
      st := t at time zone s.tz;
      en := st + make_interval(mins => dur);
      if st >= now() + make_interval(hours => s.min_notice_h)
         and not exists (select 1 from appointments a where a.status in ('pending', 'confirmed', 'done') and a.starts_at < en and a.ends_at > st)
         and not exists (select 1 from blocks b where b.starts_at < en and b.ends_at > st) then
        return next st;
      end if;
      t := t + make_interval(mins => s.slot_step);
    end loop;
  end loop;
end $$;

-- Solicitud de cita. Entra como "pendiente": la confirma el personal desde la app.
create or replace function public.public_request(
  p_service uuid, p_start timestamptz, p_name text, p_phone text,
  p_email text default null, p_note text default null, p_consent boolean default false, p_hp text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s settings%rowtype;
  dur int;
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  v_email text := nullif(btrim(coalesce(p_email, '')), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_patient uuid;
  v_id uuid;
begin
  if coalesce(p_hp, '') <> '' then return jsonb_build_object('ok', true); end if; -- trampa para bots
  if not coalesce(p_consent, false) then raise exception 'Tienes que aceptar el tratamiento de tus datos para pedir cita.'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then raise exception 'Escribe tu nombre y apellidos.'; end if;
  if v_phone !~ '^\+?[0-9]{9,15}$' then raise exception 'Escribe un teléfono válido.'; end if;
  if v_email is not null and (v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 120) then raise exception 'El correo no parece válido.'; end if;
  if v_note is not null and char_length(v_note) > 300 then raise exception 'El comentario es demasiado largo.'; end if;

  select * into s from settings where id = 1;
  select duration_min into dur from services where id = p_service and active;
  if dur is null then raise exception 'Ese servicio ya no está disponible.'; end if;

  perform pg_advisory_xact_lock(7203); -- una solicitud a la vez: dos personas no se llevan el mismo hueco
  if not exists (select 1 from public_slots(p_service, (p_start at time zone s.tz)::date) x where x = p_start) then
    raise exception 'Ese hueco acaba de ocuparse. Elige otra hora.';
  end if;
  if (select count(*) from appointments where source = 'web' and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Hay demasiadas solicitudes ahora mismo. Llámanos y te damos cita.';
  end if;

  select id into v_patient from patients where phone = v_phone;
  if v_patient is null then
    insert into patients (name, phone, email) values (v_name, v_phone, v_email) returning id into v_patient;
  elsif (select count(*) from appointments where patient_id = v_patient and status = 'pending' and starts_at > now()) >= 2 then
    raise exception 'Ya tienes solicitudes pendientes de confirmar. Te avisaremos en cuanto las revisemos.';
  end if;

  insert into appointments (patient_id, service_id, starts_at, ends_at, status, source, note)
  values (v_patient, p_service, p_start, p_start + make_interval(mins => dur), 'pending', 'web', v_note)
  returning id into v_id;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.public_info(), public.public_slots(uuid, date), public.public_request(uuid, timestamptz, text, text, text, text, boolean, text) from public;
grant execute on function public.public_info(), public.public_slots(uuid, date), public.public_request(uuid, timestamptz, text, text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.is_staff() to authenticated;

-- ============================================================================
-- Avisos: cada solicitud que entra por la web llama a la Edge Function send-push
-- (solo si se han guardado push_url y push_secret en private.settings).
-- ============================================================================
create or replace function private.notify_new_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  url text;
  secret text;
  tz text;
  who text;
  what text;
begin
  if new.source <> 'web' then return new; end if;
  select value into url from private.settings where key = 'push_url';
  select value into secret from private.settings where key = 'push_secret';
  if url is null or secret is null then return new; end if;
  select s.tz into tz from settings s where s.id = 1;
  select name into who from patients where id = new.patient_id;
  select name into what from services where id = new.service_id;
  perform net.http_post(
    url := url,
    body := jsonb_build_object(
      'title', 'Nueva solicitud de cita',
      'body', who || ' · ' || coalesce(what, 'Cita') || ' · ' || to_char(new.starts_at at time zone tz, 'DD/MM HH24:MI'),
      'link', '#/solicitudes'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', secret)
  );
  return new;
exception when others then
  return new; -- un fallo del aviso nunca debe impedir la reserva
end $$;
create trigger notify_new_request after insert on public.appointments
  for each row execute function private.notify_new_request();

-- Tiempo real: la app se actualiza sola cuando entra o cambia una cita.
alter publication supabase_realtime add table public.appointments;

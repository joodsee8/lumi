-- Lumi Studio — esquema completo de Supabase
-- ============================================================
-- Cómo se usa:
--   1. Crea un proyecto en https://supabase.com/dashboard
--   2. En el SQL Editor pega TODO este archivo y ejecútalo.
--   3. Copia .env.example como .env con la URL y la llave "publishable"
--      de tu proyecto (Project Settings → API) y corre `npm install && npm run dev`.
--   4. Abre /registro y crea tu negocio. Ya no se necesita SQL manual.
--
-- Compatibilidad: reconstruye las tablas y funciones que la app ya usaba
-- (businesses, services, schedules, blocked_dates, appointments, clients,
-- owners, get_available_slots, book_appointment, cancel_appointment) con
-- los mismos nombres de parámetros y los mismos errores, así que los
-- datos y el código existentes siguen funcionando.
--
-- Seguridad: las políticas RLS aíslan cada negocio. Lo público (negocios,
-- servicios, horarios, fechas bloqueadas) lo puede leer cualquiera sin
-- login; las citas y los datos de clientas solo los ve la dueña de ese
-- negocio. Las reservas pasan por funciones SECURITY DEFINER, nunca por
-- acceso directo a las tablas desde el navegador.
-- RLS NO se verificó en vivo: después de aplicar este archivo, crea dos
-- negocios de prueba y comprueba que desde uno no se ven las citas del otro.
--
-- Avisos en tiempo real (opcional): en el dashboard de Supabase, en
-- Database → Replication, activa la replicación de la tabla appointments
-- para que el panel de la dueña avise cuando entra una cita nueva.

-- Extensiones necesarias
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ============================================================
-- Tablas
-- ============================================================

create table if not exists businesses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  address text,
  phone text,
  timezone text not null default 'America/Mexico_City',
  cancel_hours integer not null default 24,
  -- Marca genérica por negocio (antes el giro estaba fijo en el código)
  tagline text not null default 'Reserva en línea',
  industry text not null default 'Belleza',
  logo_url text,
  -- Pagos: Mercado Pago es la opción principal en México; Stripe, alternativa.
  -- payment_link es el enlace de pago del negocio (link de Mercado Pago o
  -- Payment Link de Stripe). El anticipo se cobra fuera de la app con ese enlace.
  payment_provider text not null default 'ninguno'
    check (payment_provider in ('ninguno', 'mercado_pago', 'stripe')),
  payment_link text,
  deposit_amount numeric(10, 2) not null default 0,
  deposit_required boolean not null default false,
  -- Suscripción del negocio a Lumi (la cobra quien vende Lumi, no la clienta)
  subscription_status text not null default 'trial'
    check (subscription_status in ('trial', 'active', 'past_due', 'cancelled')),
  plan text not null default 'base',
  trial_ends_at timestamptz,
  created_at timestamptz not null default now()
);
comment on table businesses is 'Un negocio (estudio, barbería, spa...). El slug es su dirección: /<slug>.';

create table if not exists owners (
  user_id uuid primary key references auth.users (id) on delete cascade,
  business_id uuid not null references businesses (id) on delete cascade,
  created_at timestamptz not null default now()
);
comment on table owners is 'Qué usuario de Auth es dueño de qué negocio (uno a uno).';

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  name text not null,
  category text not null default 'General',
  duration_min integer not null default 60 check (duration_min >= 5 and duration_min <= 480),
  price numeric(10, 2) not null default 0 check (price >= 0),
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists services_business_idx on services (business_id, sort_order);

create table if not exists schedules (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  day_of_week integer not null check (day_of_week >= 0 and day_of_week <= 6),
  is_open boolean not null default true,
  open_time time not null default '10:00',
  close_time time not null default '19:00',
  lunch_start time,
  lunch_end time,
  unique (business_id, day_of_week)
);

create table if not exists blocked_dates (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  day date not null,
  unique (business_id, day)
);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  name text not null,
  phone text not null,
  created_at timestamptz not null default now(),
  unique (business_id, phone)
);

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  client_id uuid not null references clients (id) on delete restrict,
  service_id uuid not null references services (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  price numeric(10, 2) not null default 0,
  status text not null default 'confirmed'
    check (status in ('confirmed', 'completed', 'cancelled', 'no_show')),
  token text not null unique default encode(gen_random_bytes(12), 'hex'),
  created_by text not null default 'client' check (created_by in ('client', 'owner')),
  deposit_paid boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists appointments_business_idx on appointments (business_id, starts_at);
-- Dos citas confirmadas del mismo negocio nunca se pueden traslapar.
alter table appointments
  drop constraint if exists appointments_no_overlap;
alter table appointments
  add constraint appointments_no_overlap
  exclude using gist (business_id with =, tstzrange(starts_at, ends_at) with &&)
  where (status = 'confirmed');

create table if not exists gallery_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  title text not null default '',
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists gallery_business_idx on gallery_items (business_id, sort_order);
comment on table gallery_items is 'Fotos reales del negocio para la pestaña Galería (URL de imagen).';

-- ============================================================
-- RLS: aislamiento por negocio
-- ============================================================

alter table businesses enable row level security;
alter table owners enable row level security;
alter table services enable row level security;
alter table schedules enable row level security;
alter table blocked_dates enable row level security;
alter table clients enable row level security;
alter table appointments enable row level security;
alter table gallery_items enable row level security;

-- ¿Es este usuario dueño de este negocio?
create or replace function public.is_owner(p_business_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.owners
    where user_id = auth.uid() and business_id = p_business_id
  );
$$;

-- Negocios: cualquiera los puede ver (la página de reservas es pública),
-- solo su dueña los puede modificar. El alta se hace con create_business().
drop policy if exists "businesses_select_public" on businesses;
create policy "businesses_select_public" on businesses
  for select using (true);
drop policy if exists "businesses_update_owner" on businesses;
create policy "businesses_update_owner" on businesses
  for update using (public.is_owner(id));

-- Owners: cada quien solo ve su propio vínculo.
drop policy if exists "owners_select_self" on owners;
create policy "owners_select_self" on owners
  for select using (user_id = auth.uid());

-- Catálogo público de solo lectura; la dueña gestiona lo suyo.
drop policy if exists "services_select_public" on services;
create policy "services_select_public" on services for select using (true);
drop policy if exists "services_owner_all" on services;
create policy "services_owner_all" on services
  for all using (public.is_owner(business_id));

drop policy if exists "schedules_select_public" on schedules;
create policy "schedules_select_public" on schedules for select using (true);
drop policy if exists "schedules_owner_all" on schedules;
create policy "schedules_owner_all" on schedules
  for all using (public.is_owner(business_id));

drop policy if exists "blocked_dates_select_public" on blocked_dates;
create policy "blocked_dates_select_public" on blocked_dates for select using (true);
drop policy if exists "blocked_dates_owner_all" on blocked_dates;
create policy "blocked_dates_owner_all" on blocked_dates
  for all using (public.is_owner(business_id));

drop policy if exists "gallery_select_public" on gallery_items;
create policy "gallery_select_public" on gallery_items for select using (true);
drop policy if exists "gallery_owner_all" on gallery_items;
create policy "gallery_owner_all" on gallery_items
  for all using (public.is_owner(business_id));

-- Clientas y citas: NADIE las lee desde el navegador salvo la dueña del
-- negocio. La reserva y la cancelación de clientas pasan por las funciones
-- de abajo (SECURITY DEFINER), que no necesitan estas políticas.
drop policy if exists "clients_owner_all" on clients;
create policy "clients_owner_all" on clients
  for all using (public.is_owner(business_id));

drop policy if exists "appointments_owner_all" on appointments;
create policy "appointments_owner_all" on appointments
  for all using (public.is_owner(business_id));

-- ============================================================
-- Funciones (RPC): las que ya usaba la app, con las mismas firmas
-- ============================================================

-- Horarios libres de un servicio en un día (zona horaria del negocio).
create or replace function public.get_available_slots(
  p_slug text, p_service_id uuid, p_date date
)
returns table (slot_start timestamptz)
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_b businesses%rowtype;
  v_s services%rowtype;
  v_dow integer;
  v_open timestamptz;
  v_close timestamptz;
  v_lunch_start timestamptz;
  v_lunch_end timestamptz;
  v_is_open boolean;
begin
  select * into v_b from businesses where slug = p_slug;
  if not found then return; end if;
  select * into v_s from services
    where id = p_service_id and business_id = v_b.id and active;
  if not found then return; end if;
  if exists (select 1 from blocked_dates where business_id = v_b.id and day = p_date) then return; end if;

  v_dow := extract(dow from p_date::timestamp)::integer;
  select is_open, open_time, close_time, lunch_start, lunch_end
    into v_is_open, v_open, v_close, v_lunch_start, v_lunch_end
  from (
    select s.is_open,
      (p_date::text || ' ' || s.open_time)::timestamp at time zone v_b.timezone as open_time,
      (p_date::text || ' ' || s.close_time)::timestamp at time zone v_b.timezone as close_time,
      case when s.lunch_start is null then null
        else (p_date::text || ' ' || s.lunch_start)::timestamp at time zone v_b.timezone end as lunch_start,
      case when s.lunch_end is null then null
        else (p_date::text || ' ' || s.lunch_end)::timestamp at time zone v_b.timezone end as lunch_end
    from schedules s
    where s.business_id = v_b.id and s.day_of_week = v_dow
  ) t;
  if not found or not v_is_open then return; end if;

  return query
  select gs.slot_start
  from generate_series(
    v_open,
    v_close - make_interval(mins => v_s.duration_min),
    make_interval(mins => v_s.duration_min)
  ) as gs(slot_start)
  where (v_lunch_start is null
    or gs.slot_start + make_interval(mins => v_s.duration_min) <= v_lunch_start
    or gs.slot_start >= v_lunch_end)
    and not exists (
      select 1 from appointments a
      where a.business_id = v_b.id and a.status = 'confirmed'
        and tstzrange(a.starts_at, a.ends_at) &&
            tstzrange(gs.slot_start, gs.slot_start + make_interval(mins => v_s.duration_min))
    )
  order by gs.slot_start;
end;
$$;

-- Reserva una cita. Devuelve la fila creada (la app lee d[0]).
-- Errores con los mismos códigos que el frontend ya traduce:
-- business_not_found, invalid_name, invalid_phone, service_not_found, slot_unavailable.
-- p_deposit_paid tiene valor por defecto para que las llamadas viejas de
-- 5 argumentos sigan funcionando; la app lo manda cuando el negocio exige
-- anticipo y la clienta marcó que ya lo pagó.
create or replace function public.book_appointment(
  p_slug text, p_service_id uuid, p_starts_at timestamptz,
  p_name text, p_phone text, p_deposit_paid boolean default false
)
returns table (id uuid, token text, starts_at timestamptz, ends_at timestamptz, price numeric, deposit_paid boolean)
language plpgsql security definer
set search_path = public
as $$
declare
  v_b businesses%rowtype;
  v_s services%rowtype;
  v_digits text;
  v_client_id uuid;
  v_ends timestamptz;
  v_appt appointments%rowtype;
  v_ok boolean;
begin
  select * into v_b from businesses where slug = p_slug;
  if not found then raise exception 'business_not_found'; end if;
  if char_length(btrim(p_name)) < 2 then raise exception 'invalid_name'; end if;
  v_digits := regexp_replace(p_phone, '\D', '', 'g');
  if char_length(v_digits) < 8 then raise exception 'invalid_phone'; end if;
  select * into v_s from services
    where id = p_service_id and business_id = v_b.id and active;
  if not found then raise exception 'service_not_found'; end if;

  -- Un solo intento de reserva por negocio y horario a la vez.
  perform pg_advisory_xact_lock(hashtext(v_b.id::text), extract(epoch from p_starts_at)::integer);
  v_ends := p_starts_at + make_interval(mins => v_s.duration_min);
  select exists (
    select 1 from get_available_slots(p_slug, p_service_id, (p_starts_at at time zone v_b.timezone)::date)
    where slot_start = p_starts_at
  ) into v_ok;
  if not v_ok then raise exception 'slot_unavailable'; end if;

  insert into clients (business_id, name, phone)
    values (v_b.id, btrim(p_name), v_digits)
    on conflict (business_id, phone)
    do update set name = excluded.name
    returning clients.id into v_client_id;

  insert into appointments (business_id, client_id, service_id, starts_at, ends_at, price, status, created_by, deposit_paid)
    values (v_b.id, v_client_id, v_s.id, p_starts_at, v_ends, v_s.price, 'confirmed', 'client', coalesce(p_deposit_paid, false))
    returning * into v_appt;

  return query select v_appt.id, v_appt.token, v_appt.starts_at, v_appt.ends_at, v_appt.price, v_appt.deposit_paid;
end;
$$;

-- Cancela una cita con su token. Devuelve: cancelled | too_late |
-- already_cancelled | not_found. La app ya traduce los dos primeros.
create or replace function public.cancel_appointment(p_token text)
returns text
language plpgsql security definer
set search_path = public
as $$
declare
  v_a appointments%rowtype;
  v_b businesses%rowtype;
begin
  select * into v_a from appointments where token = p_token;
  if not found then return 'not_found'; end if;
  if v_a.status = 'cancelled' then return 'already_cancelled'; end if;
  if v_a.status <> 'confirmed' then return 'not_found'; end if;
  select * into v_b from businesses where id = v_a.business_id;
  if v_a.starts_at < now() + make_interval(hours => v_b.cancel_hours) then
    return 'too_late';
  end if;
  update appointments set status = 'cancelled' where id = v_a.id;
  return 'cancelled';
end;
$$;

-- Alta de negocio para /registro: crea negocio + horarios por defecto +
-- vínculo con la dueña, todo junto. Requiere sesión (auth.uid()).
create or replace function public.create_business(
  p_name text, p_slug text, p_phone text,
  p_timezone text, p_industry text, p_tagline text
)
returns businesses
language plpgsql security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_b businesses%rowtype;
  v_slug text := lower(regexp_replace(btrim(p_slug), '[^a-z0-9-]+', '-', 'g'));
  v_dow integer;
begin
  if v_user is null then raise exception 'not_authenticated'; end if;
  if char_length(btrim(p_name)) < 2 then raise exception 'invalid_name'; end if;
  if v_slug = '' or v_slug ~ '(^-|-$)' then raise exception 'invalid_slug'; end if;
  if exists (select 1 from businesses where slug = v_slug) then
    raise exception 'slug_taken';
  end if;
  if exists (select 1 from owners where user_id = v_user) then
    raise exception 'already_has_business';
  end if;

  insert into businesses (slug, name, phone, timezone, industry, tagline, trial_ends_at)
    values (v_slug, btrim(p_name), nullif(btrim(p_phone), ''), p_timezone,
            nullif(btrim(p_industry), ''), nullif(btrim(p_tagline), ''),
            now() + interval '14 days')
    returning * into v_b;

  -- Semana por defecto: lunes a sábado 10:00–19:00 con comida 14:00–15:00, domingo cerrado.
  for v_dow in 0..6 loop
    insert into schedules (business_id, day_of_week, is_open, open_time, close_time, lunch_start, lunch_end)
    values (v_b.id, v_dow, v_dow <> 0, '10:00', '19:00',
            case when v_dow = 0 then null else '14:00' end,
            case when v_dow = 0 then null else '15:00' end);
  end loop;

  insert into owners (user_id, business_id) values (v_user, v_b.id);
  return v_b;
end;
$$;

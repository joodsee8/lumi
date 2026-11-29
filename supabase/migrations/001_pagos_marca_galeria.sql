-- Lumi Studio — migración 001: pagos, marca genérica y galería
-- ============================================================
-- Para bases de datos que ya existían antes de esta versión (como la de
-- lumi-studio): pega este archivo en el SQL Editor de Supabase.
-- Es idempotente: se puede correr más de una vez sin duplicar nada.
-- Las bases nuevas no lo necesitan: supabase/schema.sql ya trae todo.

alter table businesses
  add column if not exists tagline text not null default 'Reserva en línea',
  add column if not exists industry text not null default 'Belleza',
  add column if not exists logo_url text,
  add column if not exists payment_provider text not null default 'ninguno'
    check (payment_provider in ('ninguno', 'mercado_pago', 'stripe')),
  add column if not exists payment_link text,
  add column if not exists deposit_amount numeric(10, 2) not null default 0,
  add column if not exists deposit_required boolean not null default false,
  add column if not exists subscription_status text not null default 'trial'
    check (subscription_status in ('trial', 'active', 'past_due', 'cancelled')),
  add column if not exists plan text not null default 'base',
  add column if not exists trial_ends_at timestamptz;

-- La galería real sustituye las fotos falsas que traía el código.
create table if not exists gallery_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  title text not null default '',
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists gallery_business_idx on gallery_items (business_id, sort_order);

alter table gallery_items enable row level security;
drop policy if exists "gallery_select_public" on gallery_items;
create policy "gallery_select_public" on gallery_items for select using (true);
drop policy if exists "gallery_owner_all" on gallery_items;
create policy "gallery_owner_all" on gallery_items
  for all using (public.is_owner(business_id));

-- El anticipo: la clienta lo paga con el enlace del negocio antes de confirmar.
alter table appointments
  add column if not exists deposit_paid boolean not null default false;

-- book_appointment actualizado: acepta p_deposit_paid (con valor por
-- defecto para que las llamadas viejas de 5 argumentos sigan funcionando)
-- y lo guarda en appointments.deposit_paid para que la dueña vea en su
-- agenda quién pagó el anticipo y quién no.
drop function if exists public.book_appointment(text, uuid, timestamptz, text, text);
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

-- El negocio de ejemplo conserva su giro original como tagline.
update businesses set tagline = 'Pestañas y uñas' where slug = 'lumi-studio' and tagline = 'Reserva en línea';

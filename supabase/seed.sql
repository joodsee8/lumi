-- Lumi Studio — datos de ejemplo (demo, no producción)
-- ============================================================
-- Se ejecuta DESPUÉS de supabase/schema.sql, en el SQL Editor.
-- Crea el negocio "Estudio Demo" en /estudio-demo con servicios,
-- horarios y fotos de ejemplo. Borra o edita lo que no quieras.
-- Nota: no crea usuarios de Auth; para entrar al admin de la demo,
-- regístrate en /registro o crea el usuario en Auth y vincúlalo con:
--   insert into owners (user_id, business_id)
--   values ('<UUID del usuario>', (select id from businesses where slug = 'estudio-demo'));

begin;

insert into businesses (slug, name, phone, timezone, cancel_hours, tagline, industry)
values (
  'estudio-demo', 'Estudio Demo', '5512345678', 'America/Mexico_City', 24,
  'Pestañas y uñas', 'Belleza'
) on conflict (slug) do nothing;

insert into services (business_id, name, category, duration_min, price, sort_order)
select id, s.name, s.category, s.duration_min, s.price, s.sort_order
from businesses b,
  (values
    ('Gelish manos', 'Uñas', 60, 350, 1),
    ('Acrílico set completo', 'Uñas', 120, 650, 2),
    ('Volumen ruso', 'Pestañas', 120, 700, 3),
    ('Lifting de pestañas', 'Pestañas', 60, 450, 4)
  ) as s(name, category, duration_min, price, sort_order)
where b.slug = 'estudio-demo'
on conflict do nothing;

-- Lunes a sábado 10:00–19:00 (comida 14:00–15:00), domingo cerrado.
insert into schedules (business_id, day_of_week, is_open, open_time, close_time, lunch_start, lunch_end)
select id, d, d <> 0, '10:00', '19:00',
  case when d = 0 then null else '14:00' end,
  case when d = 0 then null else '15:00' end
from businesses, generate_series(0, 6) as d
where slug = 'estudio-demo'
on conflict (business_id, day_of_week) do nothing;

insert into gallery_items (business_id, title, image_url, sort_order)
select id, g.title, g.image_url, g.sort_order
from businesses b,
  (values
    ('Gel rosa', 'https://picsum.photos/seed/lumi-gel/600/600', 1),
    ('Volumen', 'https://picsum.photos/seed/lumi-volumen/600/600', 2),
    ('Francés', 'https://picsum.photos/seed/lumi-frances/600/600', 3),
    ('Natural', 'https://picsum.photos/seed/lumi-natural/600/600', 4)
  ) as g(title, image_url, sort_order)
where b.slug = 'estudio-demo'
on conflict do nothing;

commit;

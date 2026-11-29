# CHANGELOG — Lumi Studio

## 0.2.0 — Para venderlo: instalación, pagos, avisos y marca genérica

- Instalación sin SQL manual: `supabase/schema.sql` reconstruye todas las tablas, las políticas RLS y las funciones `get_available_slots`, `book_appointment`, `cancel_appointment` y `create_business`; `supabase/seed.sql` trae un negocio demo; el alta de negocios es en `/registro` (cuenta + negocio + horarios por defecto, todo junto). Migración `supabase/migrations/001_pagos_marca_galeria.sql` para bases que ya existían.
- Seguridad: el `.env` salió del repositorio (también se eliminó `lumi-citas.zip`, que lo incluía) y `.gitignore` ya lo ignora; `.env.example` trae solo placeholders. Las llaves anteriores deben rotarse en Supabase porque estuvieron en un repo público.
- Pagos: Mercado Pago como opción principal y Stripe como alternativa. Cada negocio configura su enlace de pago y su anticipo en Panel → Negocio; si exige anticipo, la reserva muestra el paso de Pago antes de confirmar.
- Avisos: la confirmación muestra el token con botones para copiarlo, confirmar por WhatsApp y copiar un recordatorio; el panel avisa en vivo con Realtime cuando entra una cita y exporta la agenda a CSV. Scaffold de Edge Function en `supabase/functions/notify-appointment/` para correo (Resend) y WhatsApp (Twilio) cuando haya llaves.
- Marca genérica: el giro ya no está fijo en el código; cada negocio tiene `tagline`, `industry` y `logo_url` editables, las categorías de servicios son texto libre y la galería es real (`gallery_items`, con CRUD en Panel → Galería). El tagline por defecto de lumi-studio sigue siendo "Pestañas y uñas".
- Seguridad: políticas RLS por negocio en `schema.sql`, recuperar contraseña en el login y aislamiento de citas y clientas (solo la dueña las ve).
- Comercial: licencia MIT, páginas de Términos y Aviso de privacidad, landing en `/` con precios en `/precios` (montos por definir), CI con GitHub Actions (instalación y build), favicon y meta description.
- Correcciones de revisión: el alta en `/registro` ya no se atora si Supabase pide confirmar el correo (los datos del negocio se guardan en localStorage sin la contraseña, el formulario se prellena al volver y con sesión iniciada el alta sigue directo a crear el negocio, con botón "Ya confirmaste tu correo? Continuar"); el plan Pro ya no promete varios negocios ni recordatorios automáticos (estos últimos quedan solo como "Próximamente"); `book_appointment` ahora acepta `p_deposit_paid` y lo guarda en `appointments.deposit_paid`, la agenda muestra "Anticipo pagado" o "Anticipo pendiente" y el CSV incluye la columna Anticipo (la migración 001 trae la función actualizada para bases que ya existían).
- Citas manuales: al agendar a mano desde el panel, la dueña puede marcar si la clienta ya pagó el anticipo (solo cuando el negocio lo exige); en la agenda, las citas confirmadas y completadas tienen botón para cambiar el estado del anticipo entre pagado y pendiente.

## 0.1.0

- Primera versión: reservas en línea con horarios libres reales, cancelación con token, panel de la dueña (resumen, agenda, servicios, horarios y bloqueos) y despliegue en Vercel.

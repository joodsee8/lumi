# Lumi Studio – citas (React + Vite + Supabase)

Lumi es una app de reservas en línea para negocios de belleza y servicios: la clienta reserva en `/<slug>`, la dueña administra todo en `/<slug>/admin`. Se vende por suscripción al negocio (ver `/precios`); las clientas reservan gratis.

## Qué hace

- **Clienta** (`/lumi-studio`): servicios, horarios libres reales, reserva en 4 pasos (5 si el negocio pide anticipo) y cancelación con token. La confirmación trae el token para copiar, confirmación por WhatsApp y recordatorio listo para copiar.
- **Dueña** (`/<slug>/admin`): login, resumen con métricas y estado de suscripción, agenda (cancelar, completar, WhatsApp, cita manual, exportar CSV), servicios y precios, horarios y fechas bloqueadas, datos del negocio (marca, anticipo, suscripción) y galería de fotos reales.
- **Venta** (`/`): landing, precios y alta de negocio en `/registro` (14 días de prueba).

## Instalación (negocio nuevo, sin SQL manual)

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard) y en el SQL Editor ejecuta **todo** `supabase/schema.sql`. Si quieres datos de ejemplo, ejecuta después `supabase/seed.sql` (negocio demo en `/estudio-demo`).
2. Copia `.env.example` como `.env` y llena `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY` (Project Settings → API, llave "publishable").
3. `npm install` y `npm run dev` (normalmente http://localhost:5173).
4. Abre `/registro` y crea tu negocio. Queda con horarios por defecto (lunes a sábado 10:00–19:00, domingo cerrado) y 14 días de prueba.

## Bases que ya existían (como la de lumi-studio)

En el SQL Editor ejecuta `supabase/migrations/001_pagos_marca_galeria.sql` (idempotente: agrega las columnas nuevas y la tabla `gallery_items`). No vuelvas a correr `schema.sql` completo sobre datos reales sin revisar: las funciones se reemplazan, pero las tablas se crean solo si no existen.

## Publicar en Vercel

1. Sube la carpeta a GitHub e impórtala en Vercel (Framework: Vite).
2. En Settings → Environment Variables agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`.
3. Deploy. Las rutas (`/registro`, `/precios`, `/<slug>`, `/<slug>/admin`) ya funcionan por el rewrite de `vercel.json`.

## Variables de entorno

Ver `.env.example`. Las de pagos (`VITE_MERCADO_PAGO_PUBLIC_KEY`, `VITE_STRIPE_PUBLIC_KEY`) son opcionales: el anticipo se cobra con el **enlace de pago del negocio**, que cada dueña pone en Panel → Negocio. Las de avisos (`RESEND_API_KEY`, `TWILIO_*`) solo las usa la Edge Function, nunca el frontend.

## ⚠️ Rotación de llaves (obligatorio antes de vender)

El `.env` con las llaves de Supabase estuvo commiteado en este repo público (y dentro de `lumi-citas.zip`, ya eliminado). **Rota las llaves en Supabase** (Project Settings → API → Generate new keys) y actualiza el `.env` local y las variables de Vercel. Borrar el archivo del repo no borra el historial de git.

## Modelo de venta

- El negocio paga una suscripción a Lumi (planes en `src/Pricing.jsx`, montos por definir).
- El anticipo de las clientas lo cobra el negocio con su propio enlace de Mercado Pago o Stripe; Lumi no recibe ese dinero.
- Términos en `/terminos` y aviso de privacidad en `/privacidad` (completar nombre o razón social del responsable antes de vender).

## Estructura

- `src/App.jsx` — reservas de la clienta · `src/Admin.jsx` — panel de la dueña
- `src/Onboarding.jsx` — alta en `/registro` · `src/Pricing.jsx` — `/precios` · `src/Legal.jsx` — términos y privacidad · `src/Landing.jsx` — `/`
- `supabase/schema.sql` — tablas, RLS y funciones · `supabase/seed.sql` — demo · `supabase/migrations/` — cambios para bases existentes · `supabase/functions/notify-appointment/` — avisos por correo/WhatsApp (scaffold)

## Pendiente (no bloquea la venta, anótalo)

- Las fuentes de Google (Pixelify Sans y Plus Jakarta Sans) siguen cargándose desde el CDN; para uso sin conexión habría que autoalojarlas.
- RLS no se verificó en vivo: después de aplicar el esquema, crea dos negocios de prueba y comprueba que desde uno no se ven las citas del otro.
- Los avisos automáticos por correo/WhatsApp necesitan las llaves de Resend/Twilio y el webhook de base de datos (ver `supabase/functions/notify-appointment/index.ts`).
- Los precios de los planes Base y Pro están como "Por definir" en `src/Pricing.jsx`.

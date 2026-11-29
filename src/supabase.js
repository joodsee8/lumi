import { createClient } from '@supabase/supabase-js'
// La llave "publishable" es segura en el frontend: los permisos los controla RLS en la base de datos.
// Si faltan las variables, NO se crea el cliente: createClient(undefined, undefined)
// truena al cargar la página y React nunca se monta (pantalla en blanco, sin error visible).
// main.jsx detecta SUPABASE_CONFIGURED y muestra el aviso en vez de la app.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_KEY
export const SUPABASE_CONFIGURED = Boolean(url && key)
export const SUPABASE_MISSING = [
  !url && 'VITE_SUPABASE_URL',
  !key && 'VITE_SUPABASE_KEY',
].filter(Boolean)
export const supabase = SUPABASE_CONFIGURED ? createClient(url, key) : null

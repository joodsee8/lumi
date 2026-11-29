import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Ambient, Skeleton } from './fx'
import { slugify } from './lib'

// Alta de negocio para vender Lumi sin SQL manual:
// 1. La dueña crea su cuenta (email + contraseña).
// 2. La función create_business (schema.sql) crea el negocio, sus
//    horarios por defecto y el vínculo en owners, todo junto.
// 3. Queda con 14 días de prueba (trial) y entra a su panel.
//
// Confirmación de correo: si Supabase pide confirmar, todavía no hay
// sesión. Los datos del negocio se guardan en localStorage (clave
// lumi-onboarding-pending, SIN la contraseña) antes de registrarse, y al
// volver aquí el formulario se prellena y, con sesión ya iniciada, el alta
// sigue directo a create_business sin volver a llamar a signUp.
const PENDING_KEY = 'lumi-onboarding-pending'
const EMPTY = { name: '', slug: '', industry: 'Belleza', phone: '', timezone: 'America/Mexico_City', email: '', password: '' }

function loadPending() {
  try {
    const raw = window.localStorage.getItem(PENDING_KEY)
    if (!raw) return {}
    const p = JSON.parse(raw)
    return {
      name: typeof p.name === 'string' ? p.name : '',
      slug: typeof p.slug === 'string' ? p.slug : '',
      industry: typeof p.industry === 'string' ? p.industry : 'Belleza',
      phone: typeof p.phone === 'string' ? p.phone : '',
      timezone: typeof p.timezone === 'string' ? p.timezone : 'America/Mexico_City',
      email: typeof p.email === 'string' ? p.email : '',
    }
  } catch { return {} }
}

// Solo datos del negocio. NUNCA se guarda la contraseña.
function savePending(fields) {
  try { window.localStorage.setItem(PENDING_KEY, JSON.stringify(fields)) } catch { /* almacenamiento no disponible */ }
}
function clearPending() {
  try { window.localStorage.removeItem(PENDING_KEY) } catch { /* almacenamiento no disponible */ }
}

const TZ = [
  ['America/Mexico_City', 'Ciudad de México'],
  ['America/Monterrey', 'Monterrey'],
  ['America/Merida', 'Mérida / Cancún'],
  ['America/Tijuana', 'Tijuana'],
  ['America/Guadalajara', 'Guadalajara'],
]
const GIROS = ['Belleza', 'Uñas', 'Pestañas', 'Barbería', 'Spa', 'Otro']

export default function Onboarding() {
  const [f, setF] = useState(() => ({ ...EMPTY, ...loadPending(), password: '' }))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const [needConfirm, setNeedConfirm] = useState(false)
  const [showContinue, setShowContinue] = useState(false)
  const [panelLink, setPanelLink] = useState(false)
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s || null))
    return () => sub.subscription.unsubscribe()
  }, [])

  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  const onName = v => setF(p => ({ ...p, name: v, slug: p.slug || slugify(v) }))

  async function createBusiness() {
    const { data: b, error: e2 } = await supabase.rpc('create_business', {
      p_name: f.name.trim(), p_slug: slugify(f.slug), p_phone: f.phone.trim(),
      p_timezone: f.timezone, p_industry: f.industry,
      p_tagline: f.industry === 'Belleza' ? 'Pestañas y uñas' : f.industry,
    })
    if (e2) {
      if (e2.message.includes('slug_taken')) setErr('Esa dirección ya está ocupada. Prueba otra.')
      else if (e2.message.includes('already_has_business')) { setErr('Esa cuenta ya tiene un negocio.'); setPanelLink(true) }
      else setErr('No pudimos crear tu negocio. Intenta de nuevo.')
      return false
    }
    clearPending()
    setDone(b)
    return true
  }

  async function submit(e) {
    e.preventDefault()
    setErr(''); setPanelLink(false); setShowContinue(false)
    if (f.name.trim().length < 2) { setErr('Escribe el nombre de tu negocio.'); return }
    if (!slugify(f.slug)) { setErr('Elige una dirección válida (solo letras, números y guiones).'); return }
    // Con sesión ya iniciada no hace falta registrarse de nuevo: el alta
    // sigue directo a crear el negocio.
    if (session) {
      setBusy(true)
      await createBusiness()
      setBusy(false)
      return
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) { setErr('Escribe un correo válido.'); return }
    if (f.password.length < 6) { setErr('La contraseña necesita al menos 6 caracteres.'); return }
    setBusy(true)
    // Guarda solo los datos del negocio (nunca la contraseña) antes de
    // registrarse, para que si hay que confirmar el correo no se pierdan.
    savePending({ name: f.name.trim(), slug: slugify(f.slug), industry: f.industry, phone: f.phone.trim(), timezone: f.timezone, email: f.email.trim() })
    // El enlace de confirmación vuelve a /registro (emailRedirectTo):
    // sin esto Supabase usa el Site URL del proyecto, que por defecto es
    // localhost y el enlace no crea sesión en ningún navegador.
    const { data, error } = await supabase.auth.signUp({
      email: f.email.trim(),
      password: f.password,
      options: { emailRedirectTo: `${window.location.origin}/registro` },
    })
    if (error) {
      setBusy(false)
      if (error.message.includes('already')) {
        setErr('Ese correo ya tiene cuenta. Si ya confirmaste el correo, continúa con esa cuenta.')
        setShowContinue(true)
      } else setErr('No pudimos crear tu cuenta. Intenta de nuevo.')
      return
    }
    // Si Supabase pide confirmar el correo, aún no hay sesión: la dueña
    // confirma, vuelve aquí y sus datos ya están guardados.
    if (!data.session) { setBusy(false); setNeedConfirm(true); return }
    await createBusiness()
    setBusy(false)
  }

  // "Ya confirmaste tu correo? Continuar": revisa si ya hay sesión en
  // este navegador y, si la hay, crea el negocio sin volver a registrarse.
  async function continueWithSession() {
    setErr(''); setPanelLink(false)
    setBusy(true)
    const { data } = await supabase.auth.getSession()
    if (data.session) {
      setSession(data.session)
      setNeedConfirm(false); setShowContinue(false)
      await createBusiness()
      setBusy(false)
      return
    }
    setBusy(false)
    setErr('Aún no hay sesión en este navegador. Entra desde el panel con tu correo y contraseña.')
    setPanelLink(true)
  }

  if (session === undefined) return <><Ambient /><main><Skeleton n={2} /></main></>

  if (done) {
    return (
      <><Ambient /><main style={{ maxWidth: 560 }}>
        <div className="card pop">
          <span className="badge">Negocio creado</span>
          <h2 style={{ marginTop: 12 }}>¡Listo, {done.name}!</h2>
          <p className="mute">Tu página de reservas es <b>/{done.slug}</b> y tienes 14 días de prueba.</p>
          <p><a className="pri" style={{ display: 'inline-block', textDecoration: 'none', padding: '9px 16px', borderRadius: 10, background: 'var(--acc)', color: 'var(--onacc)', fontWeight: 700 }} href={`/${done.slug}`}>Ver mi página de reservas</a>{' '}
          <a className="btn" href={`/${done.slug}/admin`}>Ir a mi panel</a></p>
          <p className="mute">En tu panel configura servicios, horarios, galería y anticipo.</p>
        </div>
      </main></>
    )
  }

  return (
    <><Ambient /><main style={{ maxWidth: 560 }}>
      <div className="card">
        <h2>Crea tu negocio en Lumi</h2>
        <p className="mute" style={{ marginBottom: 16 }}>Sin instalaciones ni SQL: tu página de reservas queda lista en un minuto. Prueba gratis 14 días.</p>
        {session && (
          <div className="card" style={{ background: 'var(--okbg)', marginBottom: 14 }}>
            <b>Ya tienes sesión iniciada{session.user?.email ? ` como ${session.user.email}` : ''}.</b>
            <p className="mute">Termina de crear tu negocio; no hace falta registrarte de nuevo.</p>
          </div>
        )}
        {needConfirm && (
          <div className="card" style={{ background: 'var(--okbg)', marginBottom: 14 }}>
            <b>Revisa tu correo.</b>
            <p className="mute">Te mandamos un enlace para confirmar tu cuenta. Ábrelo en este mismo navegador y aparato donde te registraste, para que tu sesión quede aquí. Tus datos ya quedaron guardados en este navegador: al volver aquí podrás terminar sin reescribir todo.</p>
            <p><button className="pri" disabled={busy} onClick={continueWithSession}>Ya confirmaste tu correo? Continuar</button></p>
          </div>
        )}
        {showContinue && (
          <div className="card" style={{ background: 'var(--okbg)', marginBottom: 14 }}>
            <b>¿Ya confirmaste tu correo?</b>
            <p className="mute">Si ya lo confirmaste, continúa con esa cuenta para terminar de crear tu negocio.</p>
            <p><button className="pri" disabled={busy} onClick={continueWithSession}>Continuar con mi cuenta</button></p>
          </div>
        )}
        <form onSubmit={submit}>
          <label>Nombre de tu negocio<input value={f.name} onChange={e => onName(e.target.value)} autoComplete="organization" placeholder="Lumi Studio" required /></label>
          <label>Dirección de tu página (slug)<input value={f.slug} onChange={e => set('slug', e.target.value)} placeholder="lumi-studio" autoComplete="off" required />
            <span className="mute">Tu página será /{slugify(f.slug) || 'tu-negocio'}</span></label>
          <label>Giro<select value={f.industry} onChange={e => set('industry', e.target.value)}>{GIROS.map(g => <option key={g}>{g}</option>)}</select></label>
          <label>Teléfono / WhatsApp<input value={f.phone} onChange={e => set('phone', e.target.value)} inputMode="tel" autoComplete="tel" placeholder="5512345678" /></label>
          <label>Zona horaria<select value={f.timezone} onChange={e => set('timezone', e.target.value)}>{TZ.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          {!session && (
            <>
              <label>Correo de la dueña<input type="email" value={f.email} onChange={e => set('email', e.target.value)} autoComplete="email" required /></label>
              <label>Contraseña<input type="password" value={f.password} onChange={e => set('password', e.target.value)} autoComplete="new-password" required /></label>
            </>
          )}
          <div className="err">{err}</div>
          <button className="pri" disabled={busy}>{busy ? 'Creando…' : 'Crear mi negocio'}</button>
        </form>
        {panelLink && <p style={{ marginTop: 14 }}><a className="alink" href="/admin">Ir a mi panel</a></p>}
        <p style={{ marginTop: 14 }}><a className="alink" href="/">← Volver al inicio</a> · <a className="alink" href="/precios">Ver precios</a></p>
      </div>
    </main></>
  )
}

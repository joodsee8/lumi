import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Admin from './Admin'
import Onboarding from './Onboarding'
import Pricing from './Pricing'
import Landing from './Landing'
import { Terms, Privacy } from './Legal'
import { IS_ADMIN, IS_ONBOARDING, IS_PRICING, IS_LANDING, LEGAL_PAGE } from './lib'
import { SUPABASE_CONFIGURED, SUPABASE_MISSING } from './supabase'
import './styles.css'

// Sin variables de Supabase la app no puede arrancar: en vez de pantalla en
// blanco, se muestra qué falta y cómo arreglarlo.
function FaltaConfiguracion() {
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#faf7f8', color: '#2b2530', fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <div style={{ maxWidth: 480, background: '#fff', border: '1px solid #eadfe6', borderRadius: 16, padding: 28, boxShadow: '0 8px 30px rgba(43,37,48,.08)' }}>
        <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Falta configurar Supabase</h1>
        <p style={{ margin: '0 0 12px', lineHeight: 1.5 }}>Lumi no puede arrancar porque faltan estas variables en el despliegue:</p>
        <ul style={{ margin: '0 0 16px', paddingLeft: 20, lineHeight: 1.8 }}>
          {SUPABASE_MISSING.map((v) => <li key={v}><code>{v}</code></li>)}
        </ul>
        <p style={{ margin: '0 0 8px', lineHeight: 1.5 }}>Para arreglarlo:</p>
        <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
          <li>En Vercel: Settings → Environment Variables.</li>
          <li>Agrega las variables que faltan y guarda.</li>
          <li>Deployments → Redeploy del último deployment.</li>
        </ol>
      </div>
    </div>
  )
}

const Page = !SUPABASE_CONFIGURED ? FaltaConfiguracion
  : IS_ADMIN ? Admin
  : IS_ONBOARDING ? Onboarding
  : IS_PRICING ? Pricing
  : IS_LANDING ? Landing
  : LEGAL_PAGE === 'terminos' ? Terms
  : LEGAL_PAGE === 'privacidad' ? Privacy
  : App
createRoot(document.getElementById('root')).render(<Page />)

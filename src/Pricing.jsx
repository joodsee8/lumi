import { Ambient } from './fx'

// Precios de Lumi (venta por suscripción al negocio, no a la clienta).
// PRECIOS POR DEFINIR: Jose edita los montos aquí cuando decida el precio
// final. Mientras digan "Por definir", la página no cobra nada.
export const PLANS = [
  { id: 'trial', name: 'Prueba', price: '$0', per: '14 días', feats: ['Página de reservas con tu dirección', 'Reservas y cancelaciones en línea', 'Panel de la dueña con agenda', '1 negocio, servicios ilimitados'] },
  { id: 'base', name: 'Base', price: 'Por definir', per: 'al mes', feats: ['Todo lo de la prueba', 'Anticipo por Mercado Pago o Stripe', 'Galería de trabajos reales', 'Exportar citas a CSV'] },
  { id: 'pro', name: 'Pro', price: 'Por definir', per: 'al mes', feats: ['Todo lo de Base', 'Soporte prioritario'], soon: 'Próximamente: recordatorios automáticos por WhatsApp y correo' },
]

export default function Pricing() {
  return (
    <><Ambient />
      <header><div className="top">
        <div className="brand"><span className="logo">L</span><div>Lumi<small>Reservas en línea</small></div></div>
        <a className="alink" href="/">Inicio</a>
      </div></header>
      <main>
        <h1>Precios</h1>
        <p className="mute">Pagas por tu negocio, no por cita. Tus clientas reservan gratis.</p>
        <div className="kpis" style={{ marginTop: 20 }}>
          {PLANS.map(p => (
            <div className="card kpi" key={p.id}>
              <span className="mute">{p.name}</span>
              <b>{p.price}</b>
              <span className="mute">{p.per}</span>
              <ul className="facts">{p.feats.map(f => <li key={f}><span>{f}</span></li>)}</ul>
              {p.soon && <p className="mute">{p.soon}</p>}
              <p><a className="pri" style={{ display: 'inline-block', textDecoration: 'none', padding: '9px 16px', borderRadius: 10, background: 'var(--acc)', color: 'var(--onacc)', fontWeight: 700 }} href="/registro">Empezar</a></p>
            </div>
          ))}
        </div>
        <p className="mute">Los precios del plan Base y Pro los define el equipo de Lumi antes de cobrar. La prueba de 14 días no pide tarjeta.</p>
        <p><a className="alink" href="/terminos">Términos</a> · <a className="alink" href="/privacidad">Aviso de privacidad</a></p>
      </main>
    </>
  )
}

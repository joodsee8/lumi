import { Ambient, Sparkles } from './fx'

// Página principal de Lumi (venta): qué es, qué hace y cómo empezar.
// La reserva de cada negocio sigue en /<slug> (por ejemplo, /lumi-studio).
export default function Landing() {
  return (
    <><Ambient />
      <header><div className="top">
        <div className="brand"><span className="logo">L</span><div>Lumi<small>Reservas en línea</small></div></div>
        <a className="alink" href="/precios">Precios</a>
      </div></header>
      <main>
        <div className="hero">
          <Sparkles />
          <div className="l">
            <h1>Tu estudio, con reservas en línea</h1>
            <p>Tus clientas reservan a cualquier hora, tú ves tu agenda al instante y nadie te escribe para preguntar si hay lugar.</p>
            <a className="pri" style={{ display: 'inline-block', textDecoration: 'none', padding: '9px 16px', borderRadius: 10, background: 'var(--acc)', color: 'var(--onacc)', fontWeight: 700 }} href="/registro">Crear mi negocio</a>{' '}
            <a className="link" href="/lumi-studio">Ver la demo</a>
          </div>
          <div className="card">
            <h3>Qué incluye</h3>
            <ul className="facts">
              <li><span className="mute">Reservas</span><b>Horarios libres reales</b></li>
              <li><span className="mute">Panel</span><b>Agenda, servicios y precios</b></li>
              <li><span className="mute">Anticipo</span><b>Mercado Pago o Stripe</b></li>
              <li><span className="mute">Prueba</span><b>14 días gratis</b></li>
            </ul>
          </div>
        </div>
        <p style={{ marginTop: 22 }}><a className="alink" href="/precios">Ver precios</a> · <a className="alink" href="/terminos">Términos</a> · <a className="alink" href="/privacidad">Aviso de privacidad</a></p>
      </main>
    </>
  )
}

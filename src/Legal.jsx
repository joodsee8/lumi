import { Ambient } from './fx'

// Textos legales base. Jose debe completar el nombre o razón social del
// responsable y sus datos de contacto antes de vender a negocios reales.
function Page({ title, children }) {
  return (
    <><Ambient />
      <header><div className="top">
        <div className="brand"><span className="logo">L</span><div>Lumi<small>Reservas en línea</small></div></div>
        <a className="alink" href="/">Inicio</a>
      </div></header>
      <main style={{ maxWidth: 720 }}>
        <h1>{title}</h1>
        <div className="card" style={{ marginTop: 16 }}>{children}</div>
        <p style={{ marginTop: 14 }}><a className="alink" href="/precios">Precios</a> · <a className="alink" href="/registro">Crear mi negocio</a></p>
      </main>
    </>
  )
}

export function Terms() {
  return (
    <Page title="Términos del servicio">
      <p><b>1. Qué es Lumi.</b> Lumi es una plataforma de reservas en línea para negocios de belleza y servicios. Cada negocio tiene su propia página de reservas y su panel de administración.</p>
      <p><b>2. Prueba y suscripción.</b> Cada negocio nuevo tiene 14 días de prueba sin costo. Después, el servicio continúa con el plan contratado (ver /precios). La falta de pago puede suspender las reservas hasta regularizar la suscripción.</p>
      <p><b>3. Pagos de clientas.</b> Si el negocio cobra anticipo, la clienta lo paga con el enlace de pago del negocio (Mercado Pago o Stripe). Lumi no recibe ni guarda dinero de las clientas; el anticipo es entre la clienta y el negocio.</p>
      <p><b>4. Cancelaciones.</b> Cada negocio define con cuántas horas de anticipación se puede cancelar en línea. Pasado ese plazo, la clienta debe contactar directamente al negocio.</p>
      <p><b>5. Responsabilidad.</b> Lumi presta la herramienta de reservas; el servicio, los precios y la atención son responsabilidad de cada negocio. Lumi no se hace responsable por citas no atendidas o por acuerdos entre el negocio y sus clientas.</p>
      <p><b>6. Uso aceptable.</b> No se permite usar Lumi para fines ilícitos, para suplantar a otro negocio o para enviar spam. El incumplimiento puede suspender la cuenta.</p>
      <p className="mute">Última actualización: noviembre de 2026. Responsable: [nombre o razón social por completar].</p>
    </Page>
  )
}

export function Privacy() {
  return (
    <Page title="Aviso de privacidad">
      <p><b>Responsable.</b> [Nombre o razón social por completar], responsable del tratamiento de los datos personales en Lumi, conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP).</p>
      <p><b>Datos que recabamos.</b> De las dueñas: correo y contraseña (la contraseña se guarda cifrada por el proveedor de autenticación). De las clientas: nombre y teléfono (WhatsApp) para identificar y confirmar su cita.</p>
      <p><b>Para qué los usamos.</b> Para operar las reservas, mostrar la agenda al negocio, permitir cancelaciones y avisar de citas nuevas. No vendemos ni compartimos tus datos con terceros con fines publicitarios.</p>
      <p><b>Encargados.</b> Los datos se alojan en Supabase (base de datos y autenticación). Los pagos con anticipo se procesan en Mercado Pago o Stripe, bajo sus propios avisos de privacidad.</p>
      <p><b>Tus derechos (ARCO).</b> Puedes pedir acceso, rectificación, cancelación u oposición de tus datos escribiendo al responsable. La dueña puede borrar sus servicios, su galería y sus citas desde su panel; para borrar su cuenta debe solicitarlo al responsable.</p>
      <p className="mute">Última actualización: noviembre de 2026.</p>
    </Page>
  )
}

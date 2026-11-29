// Lumi Studio — Edge Function: avisos de citas (scaffold)
// ------------------------------------------------------------
// Qué es: el paso siguiente para avisar por correo o WhatsApp cuando
// se crea o se cancela una cita, sin llaves en el frontend.
// Hoy NO se dispara sola: es el código listo para conectarla con un
// webhook de base de datos (Database → Webhooks) que llame a esta
// función en cada INSERT/UPDATE de appointments.
//
// Para activarla (cuando Jose tenga las llaves):
//   1. supabase functions deploy notify-appointment
//   2. supabase secrets set RESEND_API_KEY=... TWILIO_ACCOUNT_SID=... \
//        TWILIO_AUTH_TOKEN=... TWILIO_WHATSAPP_FROM=whatsapp:+521...
//   3. En Supabase → Database → Webhooks, crea uno para appointments
//      (INSERT y UPDATE) que haga POST a la URL de la función.
// Sin llaves configuradas la función solo registra el aviso y responde
// ok: false, sin fallar la reserva (la reserva nunca depende de esto).
//
// Deno (runtime de Supabase Edge Functions). Sin dependencias de npm.

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

async function sendEmail(to: string, subject: string, text: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return { skipped: "sin RESEND_API_KEY" };
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: "Lumi <avisos@lumi.example>",
      to: [to],
      subject,
      text,
    }),
  });
  return { ok: r.ok, status: r.status };
}

async function sendWhatsApp(to: string, text: string) {
  const sid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const token = Deno.env.get("TWILIO_AUTH_TOKEN");
  const from = Deno.env.get("TWILIO_WHATSAPP_FROM");
  if (!sid || !token || !from) return { skipped: "sin llaves de Twilio" };
  const r = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ From: from, To: `whatsapp:${to}`, Body: text }),
    },
  );
  return { ok: r.ok, status: r.status };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "solo POST" }, 405);
  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }
  // Webhook de Supabase manda { type, record, ... }; llamada manual, el aviso directo.
  const record = (payload.record as Record<string, unknown>) ?? payload;
  const type = typeof payload.type === "string" ? payload.type : "manual";
  const summary = `Cita ${type}: ${String(record.id ?? "")} negocio ${String(record.business_id ?? "")} ` +
    `el ${String(record.starts_at ?? "")} estado ${String(record.status ?? "")}`;
  console.log("[notify-appointment]", summary);

  const results: Record<string, unknown> = {};
  if (typeof payload.email === "string") {
    results.email = await sendEmail(
      payload.email,
      "Tu cita en Lumi",
      summary,
    );
  }
  if (typeof payload.phone === "string") {
    results.whatsapp = await sendWhatsApp(payload.phone, summary);
  }
  return json({ ok: true, summary, results });
});

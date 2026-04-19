import nodemailer from 'nodemailer';

const TEMP_META = {
  caliente: { emoji: '🔥', color: '#ef4444', label: 'Caliente' },
  tibio:    { emoji: '🌡️', color: '#f97316', label: 'Tibio' },
  frio:     { emoji: '❄️', color: '#60a5fa', label: 'Frío' },
};

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

function buildHtml(leadData, analysis, rowId) {
  const al = analysis.analisis_lead;
  const meta = TEMP_META[al.temperatura] ?? TEMP_META.tibio;
  const fullName = [leadData.nombre, leadData.apellido].filter(Boolean).join(' ');

  const infoRows = [
    ['Servicio',    leadData.servicio],
    ['Presupuesto', leadData.presupuesto],
    ['Empresa',     leadData.empresa],
    ['Teléfono',    leadData.telefono],
  ]
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 0;color:#6b7280;width:120px;font-size:13px;">${k}</td>` +
        `<td style="padding:6px 0;color:#111827;font-weight:600;font-size:13px;">${v}</td></tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/></head>
<body style="font-family:'Segoe UI',system-ui,sans-serif;background:#f3f4f6;margin:0;padding:24px;">
<div style="max-width:660px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08);">

  <!-- Header -->
  <div style="background:linear-gradient(135deg,#667eea,#764ba2);padding:28px 32px;">
    <div style="font-size:12px;color:rgba(255,255,255,.7);letter-spacing:.08em;text-transform:uppercase;margin-bottom:8px;">
      Nuevo Lead · ID ${rowId}
    </div>
    <h1 style="margin:0;font-size:22px;font-weight:700;color:#fff;">
      ${meta.emoji} ${fullName}
    </h1>
    <div style="margin-top:6px;color:rgba(255,255,255,.85);font-size:14px;">
      ${leadData.email}${leadData.empresa ? ` &bull; ${leadData.empresa}` : ''}
    </div>
  </div>

  <!-- Score bar -->
  <div style="background:#fafafa;border-bottom:1px solid #e5e7eb;padding:16px 32px;display:flex;align-items:center;gap:16px;">
    <div style="background:${meta.color};color:#fff;border-radius:50%;width:48px;height:48px;line-height:48px;text-align:center;font-size:20px;font-weight:700;flex-shrink:0;">
      ${al.puntuacion}
    </div>
    <div>
      <div style="font-weight:700;color:#111827;font-size:15px;">
        Lead <span style="color:${meta.color};">${meta.label}</span> &bull; ${al.puntuacion}/10
      </div>
      <div style="color:#6b7280;font-size:13px;margin-top:2px;">${al.urgencia}</div>
    </div>
  </div>

  <div style="padding:24px 32px;">

    <!-- Datos -->
    <h3 style="margin:0 0 10px;font-size:11px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;">
      Datos del formulario
    </h3>
    <table style="width:100%;border-collapse:collapse;margin-bottom:22px;">${infoRows}</table>

    <!-- Mensaje -->
    <h3 style="margin:0 0 8px;font-size:11px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;">
      Mensaje del cliente
    </h3>
    <div style="border-left:3px solid #764ba2;background:#fafafa;padding:12px 16px;border-radius:0 8px 8px 0;color:#374151;font-size:14px;line-height:1.65;margin-bottom:22px;">
      ${leadData.mensaje}
    </div>

    <!-- Análisis -->
    <h3 style="margin:0 0 8px;font-size:11px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;">
      Análisis IA
    </h3>
    <div style="border:1px solid #e5e7eb;border-radius:10px;padding:14px 16px;font-size:13px;color:#374151;line-height:1.7;margin-bottom:22px;">
      <b>Intenciones:</b> ${al.intenciones}<br/>
      <b>Notas ventas:</b> ${al.notas_ventas}
    </div>

    ${leadData.empresa ? `
    <!-- Investigación empresa -->
    <h3 style="margin:0 0 8px;font-size:11px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;">
      Investigación de empresa
    </h3>
    <div style="border:1px solid #e5e7eb;border-radius:10px;padding:14px 16px;font-size:13px;color:#374151;line-height:1.7;margin-bottom:22px;">
      ${analysis.investigacion_empresa}
    </div>
    ` : ''}

    <!-- Resumen & acción -->
    <h3 style="margin:0 0 8px;font-size:11px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;">
      Resumen &amp; próximos pasos
    </h3>
    <div style="border:1px solid #e5e7eb;border-radius:10px;padding:14px 16px;font-size:13px;color:#374151;line-height:1.8;margin-bottom:22px;">
      ${analysis.resumen_notificacion.replace(/\n/g, '<br/>')}
    </div>

    <!-- Borrador email -->
    <h3 style="margin:0 0 8px;font-size:11px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;">
      Borrador de email listo para enviar
    </h3>
    <div style="border:1px solid #d1d5db;border-radius:10px;overflow:hidden;">
      <div style="background:#f3f4f6;padding:10px 16px;font-size:12px;color:#6b7280;border-bottom:1px solid #d1d5db;">
        <b>Asunto:</b> ${analysis.borrador_email.asunto}
      </div>
      <div style="padding:14px 16px;font-size:13px;color:#374151;line-height:1.75;white-space:pre-line;">
        ${analysis.borrador_email.cuerpo}
      </div>
    </div>

  </div>

  <!-- Footer -->
  <div style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:14px 32px;text-align:center;font-size:11px;color:#9ca3af;">
    Lead capturado automáticamente &bull; Webhook Lead Routine
  </div>

</div>
</body>
</html>`;
}

export async function sendLeadNotification(leadData, analysis, rowId) {
  const al = analysis.analisis_lead;
  const meta = TEMP_META[al.temperatura] ?? TEMP_META.tibio;
  const fullName = [leadData.nombre, leadData.apellido].filter(Boolean).join(' ');

  await getTransporter().sendMail({
    from: `"Lead Bot" <${process.env.SMTP_USER}>`,
    to: process.env.NOTIFY_EMAIL,
    subject: `${meta.emoji} Lead ${meta.label} (${al.puntuacion}/10): ${fullName}`,
    html: buildHtml(leadData, analysis, rowId),
    text: [
      `Nuevo lead: ${fullName}`,
      `Email: ${leadData.email}`,
      `Empresa: ${leadData.empresa || 'N/A'}`,
      `Temperatura: ${al.temperatura} (${al.puntuacion}/10)`,
      `Servicio: ${leadData.servicio}`,
      `Mensaje: ${leadData.mensaje}`,
      '',
      `Análisis: ${al.intenciones}`,
      `Resumen: ${analysis.resumen_notificacion}`,
    ].join('\n'),
  });

  console.log(`[mailer] Notification sent → ${process.env.NOTIFY_EMAIL}`);
}

// ═══════════════════════════════════════════
// super-coyote — Alertas por Telegram
// ═══════════════════════════════════════════

const https = require('https');
const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = require('../config/settings');

/**
 * Envía un mensaje de texto a Telegram.
 * Acepta Markdown básico (bold, italic, code).
 */
function sendMessage(text) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      chat_id:    TELEGRAM_CHAT_ID,
      text:       text,
      parse_mode: 'Markdown',
      disable_web_page_preview: false,
    });

    const options = {
      hostname: 'api.telegram.org',
      path:     `/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      method:   'POST',
      headers: {
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * Formatea y envía la alerta completa de un auto.
 * Recibe: auto normalizado + resultado de analyzers + financials + decisión
 */
async function sendAlert({ auto, analisis, financials, decision, score, escenario }) {
  const linea = '───────────────────';

  const msg = `
🚨 *OPORTUNIDAD DETECTADA*
${linea}
🏷️ *${auto.titulo}*
💰 Precio publicado: *$${fmt(auto.precio)}*
📍 Ciudad: ${auto.ciudadRaw || 'No especificada'}
📅 Publicado hace: ${auto.diasPublicado ?? '?'} días
${linea}
📊 *ANÁLISIS FINANCIERO*
- Costo total estimado: $${fmt(financials.costoTotal)}
- Precio venta estimado: $${fmt(financials.precioVenta)}
- Ganancia neta: *$${fmt(financials.ganancia)}*
- ROI: *${financials.roi}%*
- Ganancia/día estimada: $${fmt(financials.gananciaPorDia)}
${linea}
🔍 *FACTORES*
- Legal: ${analisis.legal?.resumen || 'N/A'}
- Reparación: $${fmt(analisis.reparacion?.costo)} (${analisis.reparacion?.tipo || 'N/A'})
- Logística: ${analisis.logistica?.modo || 'N/A'} — $${fmt(analisis.logistica?.costo)}
- Liquidez: ${analisis.liquidez?.velocidad || 'N/A'}
- Vendedor: ${analisis.vendedor?.tipo || 'N/A'}
${linea}
🎯 *ESCENARIO:* ${escenario || 'N/A'}
⭐ *SCORE:* ${score}/100
✅ *DECISIÓN: ${decision}*
${linea}
🔗 ${auto.link}
`.trim();

  try {
    await sendMessage(msg);
    console.log(`[Telegram] Alerta enviada: ${auto.titulo}`);
  } catch (err) {
    console.error('[Telegram] Error al enviar:', err.message);
  }
}

/**
 * Alerta simple de texto (para errores, inicio del bot, etc.)
 */
async function sendInfo(texto) {
  try {
    await sendMessage(`ℹ️ ${texto}`);
  } catch (err) {
    console.error('[Telegram] Error info:', err.message);
  }
}

// Formatea números con comas
function fmt(n) {
  if (n == null || isNaN(n)) return '?';
  return Number(n).toLocaleString('es-MX');
}

module.exports = { sendAlert, sendInfo };
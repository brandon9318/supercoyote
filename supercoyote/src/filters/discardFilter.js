// ═══════════════════════════════════════════
// super-coyote — Filtro de descarte inicial
// ═══════════════════════════════════════════

const { MAX_PRICE } = require('../config/settings');

/**
 * Recibe un auto normalizado.
 * Devuelve { descartar: true, razon: '...' }
 * o       { descartar: false }
 */
function discardFilter(auto) {

  // ── 1. Sin precio ───────────────────────
  if (!auto.precio || auto.precio <= 0) {
    return descarte('Sin precio detectado');
  }

  // ── 2. Precio fuera de rango ─────────────
  if (auto.precio > MAX_PRICE) {
    return descarte(`Precio $${auto.precio} supera el máximo $${MAX_PRICE}`);
  }

  if (auto.precio < 15000) {
    return descarte('Precio demasiado bajo, probable basura o error');
  }

  // ── 3. Palabras de alerta en título/descripción ──
  const texto = `${auto.titulo} ${auto.descripcion}`.toLowerCase();

  const PALABRAS_ROJAS = [
    // Problemas mecánicos graves
    'quemado', 'fundido', 'sin motor', 'sin transmision',
    'sin caja', 'para partes', 'de partes', 'en partes',
    'volcado', 'prensado', 'destruido', 'pérdida total',
    'perdida total', 'chocado fuerte', 'no enciende',
    'no prende', 'sin placas desde', 'motor fundido',

    // Fraudes comunes
    'negociable solo si', 'pago adelantado', 'western union',
    'gift card', 'fuera del pais', 'fuera del país',
    'militar', 'misionero', 'dios le bendiga',
    'whatsapp only', 'contactame por mail',

    // Sin documentos
    'sin papeles', 'sin factura y sin', 'no tiene papeles',
    'irregular', 'tramite pendiente', 'trámite pendiente',
  ];

  for (const palabra of PALABRAS_ROJAS) {
    if (texto.includes(palabra)) {
      return descarte(`Palabra de alerta detectada: "${palabra}"`);
    }
  }

  // ── 4. Título demasiado vago ─────────────
  if (auto.titulo.length < 8) {
    return descarte('Título demasiado corto o vacío');
  }

  // ── 5. Sin link válido ───────────────────
  if (!auto.link || auto.link.length < 10) {
    return descarte('Sin link válido');
  }

  // ── Pasa el filtro ───────────────────────
  return { descartar: false };
}

// Helper
function descarte(razon) {
  return { descartar: true, razon };
}

module.exports = { discardFilter };
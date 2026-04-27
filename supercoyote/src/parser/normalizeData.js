// ═══════════════════════════════════════════
// super-coyote — Normalización de datos
// ═══════════════════════════════════════════

/**
 * Recibe un listing crudo del scraper y devuelve
 * un objeto limpio y estandarizado listo para
 * los analyzers.
 */

function normalizeData(raw) {
  return {
    id:          extractId(raw.link),
    titulo:      cleanText(raw.titulo),
    precio:      extractPrice(raw.precio),
    descripcion: cleanText(raw.descripcion),
    link:        raw.link?.trim() || '',
    imagen:      raw.imagen?.trim() || '',
    fechaPublicacion: parseDate(raw.fecha),
    diasPublicado:    calcDias(raw.fecha),
    ciudadRaw:   cleanText(raw.ciudad),
  };
}

// ── Helpers ─────────────────────────────────

// Extrae un ID único del link para evitar duplicados
function extractId(link = '') {
  const match = link.match(/\/item\/(\d+)/);
  return match ? match[1] : link.trim();
}

// Limpia espacios, saltos de línea y caracteres raros
function cleanText(text = '') {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[^\x20-\x7EáéíóúÁÉÍÓÚñÑüÜ¿¡]/g, '')
    .trim();
}

// Extrae número desde strings como "$85,000", "85000 pesos", "USD 4,500"
function extractPrice(raw = '') {
  const str = String(raw).replace(/,/g, '').replace(/\s/g, '');

  // Detecta si está en dólares
  const isUSD = /usd|dlls?|dollars?|\$/i.test(raw);

  const match = str.match(/[\d]+(\.\d+)?/);
  if (!match) return null;

  let price = parseFloat(match[0]);

  // Conversión aproximada si viene en USD
  if (isUSD && price < 50000) {
    price = price * 18; // tipo de cambio configurable luego
  }

  return Math.round(price);
}

// Intenta parsear la fecha del anuncio
function parseDate(raw = '') {
  if (!raw) return null;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
}

// Calcula cuántos días lleva publicado
function calcDias(raw = '') {
  const fecha = parseDate(raw);
  if (!fecha) return null;
  const hoy = new Date();
  const diff = hoy - fecha;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

module.exports = { normalizeData };
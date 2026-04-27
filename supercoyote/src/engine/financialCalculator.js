// ═══════════════════════════════════════════
// super-coyote — Calculadora financiera
// ═══════════════════════════════════════════

/**
 * Recibe todos los resultados de los analyzers
 * y calcula las métricas financieras reales.
 *
 * Es el módulo más importante del sistema.
 * Basura entra = basura sale. Cuida los inputs.
 */
function calculateFinancials(auto, analisis) {
  const {
    prices,
    legal,
    reparacion,
    logistica,
    negociacion,
    frontier,
  } = analisis;

  // ── 1. Precio de compra real ─────────────
  // Usamos el precio sugerido por negociación,
  // no el precio publicado (siempre hay margen)
  const precioCompra = negociacion?.precioSugerido || auto.precio;

  // ── 2. Costos adicionales ────────────────
  const costoLegal      = legal?.costoExtra          || 0;
  const costoReparacion = reparacion?.costo           || 0;
  const costoLogistica  = logistica?.costo            || 0;
  const costoFrontera   = frontier?.aplica
    ? (frontier?.costoNacionalizacion?.total || 0)
    : 0;

  // Gastos fijos siempre presentes
  const costoGestoria   = 1500;  // gestoría / cambio de propietario
  const costoPublicidad = 500;   // publicar en Marketplace, FB, etc.
  const costoImprevisto = Math.round(precioCompra * 0.02); // 2% para imprevistos

  // ── 3. Costo total ───────────────────────
  const costoTotal = precioCompra
    + costoLegal
    + costoReparacion
    + costoLogistica
    + costoFrontera
    + costoGestoria
    + costoPublicidad
    + costoImprevisto;

  // ── 4. Precio de venta estimado ──────────
  // Usamos precio de venta rápida para ser conservadores
  const precioVenta = prices?.precioVentaRapida
    || prices?.valorMercado
    || 0;

  // ── 5. Ganancia neta ─────────────────────
  const ganancia = precioVenta - costoTotal;

  // ── 6. ROI ───────────────────────────────
  const roi = costoTotal > 0
    ? Math.round((ganancia / costoTotal) * 100)
    : 0;

  // ── 7. Ganancia por día ──────────────────
  const diasVenta      = analisis.liquidez?.diasEstimados || 20;
  const gananciaPorDia = diasVenta > 0
    ? Math.round(ganancia / diasVenta)
    : 0;

  // ── 8. Punto de equilibrio ───────────────
  // Precio mínimo de venta para no perder
  const puntoEquilibrio = costoTotal;

  // ── 9. Margen de seguridad ───────────────
  // Cuánto puede bajar el precio de venta antes de perder
  const margenSeguridad = precioVenta > 0
    ? Math.round(((precioVenta - costoTotal) / precioVenta) * 100)
    : 0;

  // ── 10. ¿Es viable? ──────────────────────
  const esViable = ganancia > 0 && roi > 0;

  return {
    // Inputs clave
    precioCompra,
    precioVenta,

    // Desglose de costos
    costos: {
      legal:        costoLegal,
      reparacion:   costoReparacion,
      logistica:    costoLogistica,
      frontera:     costoFrontera,
      gestoria:     costoGestoria,
      publicidad:   costoPublicidad,
      imprevisto:   costoImprevisto,
      total:        costoTotal,
    },

    // Métricas principales
    costoTotal,
    ganancia,
    roi,
    gananciaPorDia,
    puntoEquilibrio,
    margenSeguridad,
    diasVenta,
    esViable,

    resumen: buildResumen(ganancia, roi, gananciaPorDia, esViable),
  };
}

// ── Resumen ──────────────────────────────────

function buildResumen(ganancia, roi, gananciaPorDia, esViable) {
  if (!esViable) {
    return `🔴 No viable — Ganancia: $${ganancia.toLocaleString('es-MX')} | ROI: ${roi}%`;
  }

  const icono = roi >= 25 ? '🚀'
              : roi >= 15 ? '✅'
              : roi >= 8  ? '👍'
              : '⚠️';

  return `${icono} Ganancia: $${ganancia.toLocaleString('es-MX')} | ` +
         `ROI: ${roi}% | ` +
         `$${gananciaPorDia.toLocaleString('es-MX')}/día`;
}

/**
 * Imprime desglose completo en consola (útil para debug)
 */
function printDesglose(financials) {
  const { costos, precioCompra, precioVenta, ganancia, roi, gananciaPorDia } = financials;

  console.log('\n💰 DESGLOSE FINANCIERO');
  console.log('─'.repeat(40));
  console.log(`  Precio compra (negociado): $${precioCompra.toLocaleString('es-MX')}`);
  console.log(`  + Legal:                  $${costos.legal.toLocaleString('es-MX')}`);
  console.log(`  + Reparación:             $${costos.reparacion.toLocaleString('es-MX')}`);
  console.log(`  + Logística:              $${costos.logistica.toLocaleString('es-MX')}`);
  console.log(`  + Frontera:               $${costos.frontera.toLocaleString('es-MX')}`);
  console.log(`  + Gestoría:               $${costos.gestoria.toLocaleString('es-MX')}`);
  console.log(`  + Publicidad:             $${costos.publicidad.toLocaleString('es-MX')}`);
  console.log(`  + Imprevisto (2%):        $${costos.imprevisto.toLocaleString('es-MX')}`);
  console.log('─'.repeat(40));
  console.log(`  COSTO TOTAL:              $${costos.total.toLocaleString('es-MX')}`);
  console.log(`  Precio venta estimado:    $${precioVenta.toLocaleString('es-MX')}`);
  console.log('─'.repeat(40));
  console.log(`  GANANCIA NETA:            $${ganancia.toLocaleString('es-MX')}`);
  console.log(`  ROI:                      ${roi}%`);
  console.log(`  Ganancia/día:             $${gananciaPorDia.toLocaleString('es-MX')}`);
  console.log('─'.repeat(40) + '\n');
}

module.exports = { calculateFinancials, printDesglose };
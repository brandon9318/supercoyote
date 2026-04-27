// ═══════════════════════════════════════════
// super-coyote — Motor de decisiones
// ═══════════════════════════════════════════

/**
 * Juez final del sistema.
 * Recibe score + financials + analisis y decide:
 *
 *  🎯 SNIPER  — Compra inmediata, oportunidad clara
 *  💼 TRADE   — Vale la pena, pero sin urgencia
 *  ⏳ HOLD    — Interesante pero faltan datos o margen
 *  🚫 TRAMPA  — No tocar, riesgo alto o sin ganancia
 */
function decide(score, financials, analisis) {
  // Verificaciones de descarte inmediato
  const trampa = checkTrampa(score, financials, analisis);
  if (trampa) return buildResult('TRAMPA', trampa.razon, score, financials);

  // Verificaciones de hold
  const hold = checkHold(score, financials, analisis);
  if (hold) return buildResult('HOLD', hold.razon, score, financials);

  // Verificaciones de sniper
  const sniper = checkSniper(score, financials, analisis);
  if (sniper) return buildResult('SNIPER', sniper.razon, score, financials);

  // Por descarte: TRADE
  return buildResult('TRADE', 'Oportunidad viable sin urgencia extrema', score, financials);
}

// ── TRAMPA ───────────────────────────────────

function checkTrampa(score, financials, analisis) {
  const { legal, reparacion } = analisis;

  // Score muy bajo
  if (score.total < 20)
    return { razon: `Score muy bajo (${score.total}/100)` };

  // Sin ganancia real
  if (!financials.esViable)
    return { razon: 'Sin ganancia — costo supera precio de venta' };

  // Ganancia negativa
  if (financials.ganancia <= 0)
    return { razon: `Ganancia negativa: $${financials.ganancia.toLocaleString('es-MX')}` };

  // ROI miserable
  if (financials.roi < 5)
    return { razon: `ROI demasiado bajo: ${financials.roi}%` };

  // Riesgo legal crítico
  if (legal?.riesgo === 'critico')
    return { razon: `Riesgo legal crítico: ${legal.tipo}` };

  // Reporte de robo
  if (legal?.adeudos?.robo)
    return { razon: 'Posible reporte de robo activo' };

  // Reparación imposible de recuperar
  if (reparacion?.costo > 50000 && financials.roi < 15)
    return { razon: `Reparación muy cara ($${reparacion.costo.toLocaleString('es-MX')}) sin ROI suficiente` };

  // Salvage title
  if (legal?.tipo === 'salvage')
    return { razon: 'Título salvage — no vendible fácilmente en MX' };

  // Sin papeles
  if (legal?.tipo === 'sin_papeles')
    return { razon: 'Sin documentos — riesgo legal alto' };

  return null;
}

// ── HOLD ─────────────────────────────────────

function checkHold(score, financials, analisis) {
  const { legal, liquidez, logistica, vehiculo } = analisis;

  // Score medio-bajo
  if (score.total < 35)
    return { razon: `Score bajo (${score.total}/100) — requiere más análisis` };

  // ROI bajo pero positivo
  if (financials.roi < 10)
    return { razon: `ROI bajo (${financials.roi}%) — margen insuficiente` };

  // Ganancia baja absoluta
  if (financials.ganancia < 8000)
    return { razon: `Ganancia muy baja: $${financials.ganancia.toLocaleString('es-MX')}` };

  // Venta muy lenta
  if (liquidez?.velocidad === 'lento' && financials.roi < 20)
    return { razon: 'Venta lenta + ROI moderado — capital inmovilizado mucho tiempo' };

  // Logística muy cara
  if (logistica?.costo > 15000)
    return { razon: `Logística muy cara: $${logistica.costo.toLocaleString('es-MX')}` };

  // Legal dudoso sin compensación de precio
  if (legal?.tipo === 'dudoso' && financials.roi < 20)
    return { razon: 'Estatus legal dudoso sin margen suficiente para el riesgo' };

  // Auto muy viejo con km altos
  const anio = vehiculo?.anio || 2010;
  const km   = vehiculo?.km   || 100000;
  if (anio < 2008 && km > 180000 && financials.roi < 25)
    return { razon: `Auto viejo (${anio}) con ${km.toLocaleString()} km — riesgo de fallas` };

  // Americano sin margen suficiente para cubrir nacionalización
  if (legal?.tipo === 'americano' && financials.roi < 18)
    return { razon: 'Americano — margen insuficiente para cubrir costos de nacionalización' };

  return null;
}

// ── SNIPER ───────────────────────────────────

function checkSniper(score, financials, analisis) {
  const { liquidez, legal, vendedor, negociacion } = analisis;

  // Score élite
  if (score.total >= 80
    && financials.roi >= 20
    && financials.ganancia >= 25000
    && liquidez?.velocidad !== 'lento'
    && legal?.riesgo !== 'alto'
  ) return { razon: `Score élite ${score.total}/100 con ROI ${financials.roi}% y ganancia $${financials.ganancia.toLocaleString('es-MX')}` };

  // Ganga clara: precio muy por debajo del mercado
  const descuento = analisis.prices?.descuentoVsMercado || 0;
  if (descuento >= 25
    && financials.roi >= 18
    && legal?.riesgo === 'bajo'
  ) return { razon: `Precio ${descuento}% bajo mercado con documentos limpios` };

  // Vendedor urgente + buen margen
  if (vendedor?.urgencia === 'alta'
    && financials.roi >= 15
    && financials.ganancia >= 15000
    && score.total >= 60
  ) return { razon: `Vendedor urgente con margen real de $${financials.ganancia.toLocaleString('es-MX')}` };

  // Negociación con mucho margen disponible
  if (negociacion?.margenTotal >= 20
    && financials.roi >= 20
    && score.total >= 65
  ) return { razon: `${negociacion.margenTotal}% de margen de negociación disponible` };

  // Venta rápida + buen ROI + legal limpio
  if (liquidez?.velocidad === 'rapido'
    && financials.roi >= 18
    && legal?.tipo === 'nacional'
    && score.total >= 60
  ) return { razon: `Venta rápida garantizada con ROI ${financials.roi}% y factura original` };

  return null;
}

// ── Builder de resultado ─────────────────────

function buildResult(decision, razon, score, financials) {
  const config = {
    SNIPER: { icono: '🎯', prioridad: 1, accion: 'Comprar hoy mismo' },
    TRADE:  { icono: '💼', prioridad: 2, accion: 'Vale la pena, sin urgencia' },
    HOLD:   { icono: '⏳', prioridad: 3, accion: 'Monitorear o pedir más datos' },
    TRAMPA: { icono: '🚫', prioridad: 4, accion: 'No contactar' },
  };

  const { icono, prioridad, accion } = config[decision];

  return {
    decision,
    icono,
    prioridad,
    accion,
    razon,
    score:    score.total,
    nivel:    score.nivel,
    ganancia: financials.ganancia,
    roi:      financials.roi,
    resumen:  `${icono} ${decision} — ${razon} — Score: ${score.total}/100`,
  };
}

module.exports = { decide };
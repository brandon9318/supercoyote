// ═══════════════════════════════════════════
// super-coyote — Motor de scoring
// ═══════════════════════════════════════════

/**
 * Convierte todos los resultados del análisis
 * en un score único de 0 a 100.
 *
 * El score pondera:
 *  - Margen financiero     (35%)
 *  - Velocidad de venta    (20%)
 *  - Riesgo legal          (20%)
 *  - Logística             (10%)
 *  - Perfil del vendedor   (10%)
 *  - Condición del auto    (5%)
 */
function scoreVehicle(financials, analisis) {
  const scoreFinanciero  = calcScoreFinanciero(financials);
  const scoreLiquidez    = calcScoreLiquidez(analisis.liquidez);
  const scoreLegal       = calcScoreLegal(analisis.legal);
  const scoreLogistica   = calcScoreLogistica(analisis.logistica);
  const scoreVendedor    = calcScoreVendedor(analisis.vendedor);
  const scoreCondicion   = calcScoreCondicion(analisis.vehiculo);

  // Ponderación
  const scoreFinal = Math.round(
    scoreFinanciero  * 0.35 +
    scoreLiquidez    * 0.20 +
    scoreLegal       * 0.20 +
    scoreLogistica   * 0.10 +
    scoreVendedor    * 0.10 +
    scoreCondicion   * 0.05
  );

  const nivel    = getNivel(scoreFinal);
  const etiqueta = getEtiqueta(scoreFinal, analisis);

  return {
    total: Math.min(Math.max(scoreFinal, 0), 100),
    nivel,
    etiqueta,
    desglose: {
      financiero:  { score: scoreFinanciero,  peso: '35%' },
      liquidez:    { score: scoreLiquidez,    peso: '20%' },
      legal:       { score: scoreLegal,       peso: '20%' },
      logistica:   { score: scoreLogistica,   peso: '10%' },
      vendedor:    { score: scoreVendedor,     peso: '10%' },
      condicion:   { score: scoreCondicion,   peso: '5%'  },
    },
    resumen: buildResumen(scoreFinal, nivel, etiqueta),
  };
}

// ── Score financiero ─────────────────────────

function calcScoreFinanciero(financials) {
  if (!financials || !financials.esViable) return 0;

  const { roi, ganancia, margenSeguridad, gananciaPorDia } = financials;

  let score = 0;

  // ROI — el más importante
  if (roi >= 40)      score += 40;
  else if (roi >= 30) score += 33;
  else if (roi >= 20) score += 25;
  else if (roi >= 15) score += 18;
  else if (roi >= 10) score += 10;
  else if (roi >= 5)  score += 5;
  else                score += 0;

  // Ganancia absoluta en MXN
  if (ganancia >= 60000)      score += 30;
  else if (ganancia >= 40000) score += 24;
  else if (ganancia >= 25000) score += 18;
  else if (ganancia >= 15000) score += 10;
  else if (ganancia >= 8000)  score += 5;
  else                        score += 0;

  // Margen de seguridad
  if (margenSeguridad >= 25)      score += 20;
  else if (margenSeguridad >= 15) score += 13;
  else if (margenSeguridad >= 10) score += 8;
  else                            score += 3;

  // Ganancia por día (eficiencia de capital)
  if (gananciaPorDia >= 2000)      score += 10;
  else if (gananciaPorDia >= 1000) score += 6;
  else if (gananciaPorDia >= 500)  score += 3;

  return Math.min(score, 100);
}

// ── Score liquidez ───────────────────────────

function calcScoreLiquidez(liquidez) {
  if (!liquidez) return 30;

  const tabla = {
    rapido: 90,
    medio:  55,
    lento:  20,
  };

  return tabla[liquidez.velocidad] ?? 30;
}

// ── Score legal ──────────────────────────────

function calcScoreLegal(legal) {
  if (!legal) return 50;

  // Si es crítico, score mínimo
  if (legal.riesgo === 'critico') return 0;

  const tablaRiesgo = {
    bajo:   90,
    medio:  55,
    alto:   20,
    critico: 0,
  };

  const tablaTipo = {
    nacional:    100,
    decreto:     70,
    americano:   45,
    dudoso:      35,
    salvage:     5,
    sin_papeles: 0,
  };

  const scoreRiesgo = tablaRiesgo[legal.riesgo]  ?? 30;
  const scoreTipo   = tablaTipo[legal.tipo]       ?? 30;

  return Math.round((scoreRiesgo + scoreTipo) / 2);
}

// ── Score logística ──────────────────────────

function calcScoreLogistica(logistica) {
  if (!logistica) return 50;

  // Mientras más cerca y más barato, mejor
  const { distancia, costo } = logistica;

  let score = 100;

  if (distancia > 500)       score -= 50;
  else if (distancia > 300)  score -= 35;
  else if (distancia > 150)  score -= 20;
  else if (distancia > 50)   score -= 10;

  if (costo > 10000)         score -= 20;
  else if (costo > 5000)     score -= 10;
  else if (costo > 2000)     score -= 5;

  return Math.max(score, 0);
}

// ── Score vendedor ───────────────────────────

function calcScoreVendedor(vendedor) {
  if (!vendedor) return 50;
  return vendedor.score ?? 50;
}

// ── Score condición ──────────────────────────

function calcScoreCondicion(vehiculo) {
  if (!vehiculo) return 50;

  const tabla = {
    excelente: 100,
    bueno:     80,
    regular:   55,
    malo:      20,
    partes:    0,
  };

  return tabla[vehiculo.condicion] ?? 55;
}

// ── Nivel ────────────────────────────────────

function getNivel(score) {
  if (score >= 80) return 'S';   // élite
  if (score >= 65) return 'A';   // excelente
  if (score >= 50) return 'B';   // bueno
  if (score >= 35) return 'C';   // regular
  if (score >= 20) return 'D';   // malo
  return 'F';                    // descarte
}

// ── Etiqueta descriptiva ─────────────────────

function getEtiqueta(score, analisis) {
  const legal    = analisis?.legal?.tipo;
  const velocidad = analisis?.liquidez?.velocidad;
  const tipo     = analisis?.vehiculo?.tipo;

  if (score >= 80) {
    if (velocidad === 'rapido') return '🎯 SNIPER PERFECTO';
    return '🚀 OPORTUNIDAD ÉLITE';
  }

  if (score >= 65) {
    if (legal === 'americano') return '🇺🇸 FRONTERIZO RENTABLE';
    if (tipo === 'pickup')     return '🛻 PICKUP RENTABLE';
    return '✅ BUENA OPORTUNIDAD';
  }

  if (score >= 50) {
    return '👍 OPORTUNIDAD NORMAL';
  }

  if (score >= 35) {
    return '⚠️ REVISAR CON CUIDADO';
  }

  return '❌ NO RECOMENDADO';
}

// ── Resumen ──────────────────────────────────

function buildResumen(score, nivel, etiqueta) {
  const barra = buildBarra(score);
  return `[${nivel}] ${score}/100 ${barra} — ${etiqueta}`;
}

function buildBarra(score) {
  const llenos  = Math.round(score / 10);
  const vacios  = 10 - llenos;
  return '█'.repeat(llenos) + '░'.repeat(vacios);
}

module.exports = { scoreVehicle };
// ═══════════════════════════════════════════
// super-coyote — Analizador de negociación
// ═══════════════════════════════════════════

/**
 * Estima el margen de negociación real basándose en:
 * - Días que lleva publicado el anuncio
 * - Tipo de vendedor (particular vs lote)
 * - Señales de urgencia en el texto
 * - Precio vs mercado
 */
function analyzeNegotiation(auto, vendedor, prices) {
  const diasPublicado  = auto.diasPublicado ?? 0;
  const precioActual   = auto.precio;

  const margenBase     = calcMargenBase(diasPublicado);
  const ajusteVendedor = getAjusteVendedor(vendedor);
  const ajusteUrgencia = getAjusteUrgencia(auto);
  const ajusteMercado  = getAjusteMercado(precioActual, prices);

  // Margen total de negociación (% del precio)
  const margenTotal = Math.min(
    margenBase + ajusteVendedor + ajusteUrgencia + ajusteMercado,
    35  // tope máximo razonable de 35%
  );

  const ahorroPotencial   = Math.round(precioActual * (margenTotal / 100));
  const precioObjetivo    = Math.round(precioActual - ahorroPotencial);
  const precioMinimo      = Math.round(precioActual * 0.72); // piso absoluto
  const precioSugerido    = Math.max(precioObjetivo, precioMinimo);

  const estrategia = buildEstrategia(diasPublicado, vendedor, margenTotal);

  return {
    diasPublicado,
    margenTotal,          // % estimado de bajada posible
    ahorroPotencial,      // MXN que puedes ahorrar
    precioObjetivo,       // precio al que apuntar
    precioSugerido,       // precio inicial de oferta
    precioMinimo,         // piso absoluto (no tiene caso ofrecer menos)
    estrategia,           // texto con táctica recomendada
    resumen: buildResumen(margenTotal, ahorroPotencial, precioSugerido),
  };
}

// ── Margen base por días publicado ───────────

function calcMargenBase(dias) {
  if (dias === null || dias === undefined) return 5;
  if (dias <= 1)   return 3;   // recién publicado — poca palanca
  if (dias <= 3)   return 5;
  if (dias <= 7)   return 8;   // una semana — empieza la presión
  if (dias <= 14)  return 12;  // dos semanas — ya está ansioso
  if (dias <= 21)  return 16;
  if (dias <= 30)  return 20;  // un mes — mucha presión
  if (dias <= 45)  return 24;
  return 28;                   // más de 45 días — desesperado
}

// ── Ajuste por tipo de vendedor ──────────────

function getAjusteVendedor(vendedor) {
  if (!vendedor) return 0;

  // Particular con urgencia = más margen
  if (vendedor.tipo === 'particular' && vendedor.urgencia === 'alta')
    return 5;

  // Particular normal = margen estándar
  if (vendedor.tipo === 'particular')
    return 3;

  // Lote / agencia = menos margen (ya tienen precio calculado)
  if (vendedor.tipo === 'lote')
    return 1;

  return 2;
}

// ── Ajuste por urgencia detectada ────────────

function getAjusteUrgencia(auto) {
  const texto = `${auto.titulo} ${auto.descripcion}`.toLowerCase();

  let ajuste = 0;

  // Señales de urgencia fuerte
  if (/urgente|urge|necesito vender|vendo rapido|vendo rápido|doy facilidades/.test(texto))
    ajuste += 5;

  // Necesidad económica
  if (/necesito el dinero|me urge|por necesidad|cambio de trabajo|me voy|emigro|emigrando/.test(texto))
    ajuste += 4;

  // Precio negociable explícito
  if (/negociable|a tratar|precio a tratar|acepto oferta|escucho ofertas/.test(texto))
    ajuste += 3;

  // Ya bajó precio antes
  if (/baje precio|bajé precio|precio reducido|precio especial/.test(texto))
    ajuste += 2;

  return Math.min(ajuste, 10); // tope de 10% por urgencia
}

// ── Ajuste por posición vs mercado ───────────

function getAjusteMercado(precio, prices) {
  if (!prices || !prices.valorMercado) return 0;

  const diferencia = prices.valorMercado - precio;
  const pct = (diferencia / prices.valorMercado) * 100;

  // Si ya está muy barato vs mercado, poco margen para bajar más
  if (pct >= 20) return -3;  // ya está barato, baja el margen
  if (pct >= 10) return 0;
  if (pct >= 0)  return 2;   // precio normal, hay margen
  if (pct < 0)   return 4;   // está caro vs mercado, más palanca

  return 0;
}

// ── Estrategia de negociación ────────────────

function buildEstrategia(dias, vendedor, margen) {
  // Recién publicado
  if (dias <= 3) {
    return 'Anuncio reciente. Ofrece el precio con una sola objeción ' +
           '("vi uno igual más barato"). No presiones, espera respuesta.';
  }

  // Una semana
  if (dias <= 7) {
    return 'Una semana publicado. Ofrece directo con: "¿Cuánto es lo menos?" ' +
           'Si no baja, propón precio y di que tienes el efectivo hoy.';
  }

  // Dos semanas
  if (dias <= 14) {
    return 'Dos semanas sin vender. El vendedor ya siente la presión. ' +
           'Ofrece precio objetivo directo. Menciona que tienes efectivo ' +
           'y puedes cerrar hoy mismo.';
  }

  // Un mes o más
  if (dias <= 30) {
    return 'Un mes publicado = vendedor ansioso. Visita, señala detalles ' +
           'con calma (sin exagerar), y ofrece precio final diciendo: ' +
           '"Es lo que tengo disponible, ¿cerramos hoy?"';
  }

  // Más de 30 días
  return 'Más de un mes sin vender. Máxima palanca. Ofrece precio mínimo ' +
         'con efectivo en mano. Si hay detalles reales, úsalos como argumento. ' +
         'El vendedor probablemente ya bajó expectativas.';
}

// ── Resumen ──────────────────────────────────

function buildResumen(margen, ahorro, precioSugerido) {
  const icono = margen >= 20 ? '🔥'
              : margen >= 12 ? '💪'
              : margen >= 7  ? '👍'
              : '😐';

  return `${icono} Margen estimado ${margen}% — ` +
         `Ahorro posible $${ahorro.toLocaleString('es-MX')} — ` +
         `Ofrecer $${precioSugerido.toLocaleString('es-MX')}`;
}

module.exports = { analyzeNegotiation };
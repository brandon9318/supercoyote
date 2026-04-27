// ═══════════════════════════════════════════
// super-coyote — Analizador legal / documental
// ═══════════════════════════════════════════

function analyzeLegal(auto) {
  const texto = `${auto.titulo} ${auto.descripcion}`.toLowerCase();

  const tipo        = detectTipoLegal(texto);
  const adeudos     = detectAdeudos(texto);
  const aseguradora = detectAseguradora(texto);
  const alertas     = buildAlertas(tipo, adeudos, aseguradora, texto);
  const riesgo      = calcRiesgo(tipo, adeudos, aseguradora, alertas);
  const costoExtra  = estimaCostoLegal(tipo, adeudos);

  return {
    tipo,
    adeudos,
    aseguradora,
    alertas,
    riesgo,
    costoExtra,
    resumen: buildResumen(tipo, adeudos, riesgo, costoExtra),
    viable: riesgo !== 'critico',
  };
}

// ── Tipo legal ───────────────────────────────

function detectTipoLegal(texto) {
  if (/sin factura|sin papeles|no tiene factura|sin título|sin titulo|no cuenta con papeles|papeles en tramite|tramite pendiente/.test(texto))
    return 'sin_papeles';

  if (/salvage|salv title|titulo salvamento|pérdida total|perdida total|total loss/.test(texto))
    return 'salvage';

  if (/americano|de america|importado|california|texas|arizona|florida|illinois|placas usa|fronterizo sin regular|sin nacionalizar/.test(texto))
    return 'americano';

  if (/decreto|regularizado|programa de regularizacion|regularización|amnistia|amnistía/.test(texto))
    return 'decreto';

  if (/factura original|factura mexicana|factura a nombre|papeles en orden|con factura|documentos completos|todo en orden|tenencia pagada/.test(texto))
    return 'nacional';

  return 'dudoso';
}

// ── Adeudos ──────────────────────────────────

function detectAdeudos(texto) {
  const result = {
    tenencia:     false,
    verificacion: false,
    placas:       false,
    multas:       false,
    robo:         false,
    detalle:      [],
  };

  if (/adeudo de tenencia|tenencia pendiente|tenencia atrasada|debe tenencia|sin tenencia/.test(texto)) {
    result.tenencia = true;
    result.detalle.push('Adeudo de tenencia');
  }

  if (/sin verificar|no verifica|verificacion pendiente|verificación pendiente|no pasa verif/.test(texto)) {
    result.verificacion = true;
    result.detalle.push('Verificación pendiente');
  }

  if (/baja de placas|placas dadas de baja|sin placas|placas vencidas|placa vencida/.test(texto)) {
    result.placas = true;
    result.detalle.push('Placas dadas de baja o vencidas');
  }

  if (/multas|infracciones|adeudo vial|adeudos viales/.test(texto)) {
    result.multas = true;
    result.detalle.push('Posibles multas o infracciones');
  }

  if (/robado|reporte de robo|con reporte|reporte activo/.test(texto)) {
    result.robo = true;
    result.detalle.push('⚠️ Posible reporte de robo');
  }

  result.tieneAdeudos = result.tenencia || result.verificacion ||
                        result.placas   || result.multas || result.robo;

  return result;
}

// ── Aseguradora ──────────────────────────────

function detectAseguradora(texto) {
  if (/aseguradora|siniestro|reclamacion|reclamación|seguro lo reparo|seguro lo arreglo|pago el seguro|daño de seguro|accidente con seguro/.test(texto)) {
    return {
      involucrada: true,
      detalle: 'Posible historial de siniestro con aseguradora',
    };
  }
  return { involucrada: false, detalle: null };
}

// ── Alertas ──────────────────────────────────

function buildAlertas(tipo, adeudos, aseguradora, texto) {
  const alertas = [];

  if (tipo === 'sin_papeles')
    alertas.push('🚫 Vendedor admite no tener documentos');

  if (tipo === 'salvage')
    alertas.push('🚫 Título salvage — muy difícil de vender en MX');

  if (tipo === 'americano')
    alertas.push('⚠️ Requiere proceso de nacionalización');

  if (adeudos.robo)
    alertas.push('🚨 POSIBLE REPORTE DE ROBO — no comprar sin verificar');

  if (adeudos.tenencia)
    alertas.push('💸 Adeudo de tenencia — negociar descuento');

  if (adeudos.verificacion)
    alertas.push('🔧 No pasa verificación — requiere inversión');

  if (aseguradora.involucrada)
    alertas.push('📋 Historial de siniestro — revisar título');

  if (/no circula lunes|hoy no circula/.test(texto))
    alertas.push('🚗 Restricción de circulación');

  return alertas;
}

// ── Riesgo ───────────────────────────────────

function calcRiesgo(tipo, adeudos, aseguradora, alertas) {
  if (tipo === 'sin_papeles' || adeudos.robo) return 'critico';
  if (tipo === 'salvage')                      return 'critico';
  if (tipo === 'americano' && aseguradora.involucrada) return 'alto';
  if (alertas.length >= 3)                     return 'alto';
  if (tipo === 'americano' || tipo === 'dudoso' || alertas.length >= 2) return 'medio';
  if (tipo === 'decreto' || aseguradora.involucrada) return 'medio';
  return 'bajo';
}

// ── Costo extra ──────────────────────────────

function estimaCostoLegal(tipo, adeudos) {
  const costosTipo = {
    nacional:    0,
    decreto:     2000,
    americano:   25000,
    salvage:     40000,
    sin_papeles: 15000,
    dudoso:      5000,
  };

  let costo = costosTipo[tipo] ?? 5000;

  if (adeudos.tenencia)     costo += 3500;
  if (adeudos.verificacion) costo += 2500;
  if (adeudos.placas)       costo += 1500;
  if (adeudos.multas)       costo += 2000;

  return costo;
}

// ── Resumen ──────────────────────────────────

function buildResumen(tipo, adeudos, riesgo, costoExtra) {
  const iconos     = { bajo: '✅', medio: '⚠️', alto: '🔴', critico: '🚫' };
  const tipoLabel  = {
    nacional:    'Nacional con factura',
    decreto:     'Regularizado por decreto',
    americano:   'Americano sin nacionalizar',
    salvage:     'Título salvage',
    sin_papeles: 'Sin papeles',
    dudoso:      'Estatus dudoso',
  };

  return `${iconos[riesgo]} ${tipoLabel[tipo] || tipo} — ` +
         `Riesgo ${riesgo} — Costo extra est. $${costoExtra.toLocaleString('es-MX')}`;
}

module.exports = { analyzeLegal };
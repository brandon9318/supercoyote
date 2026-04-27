// ═══════════════════════════════════════════
// super-coyote — Estimador de costos de reparación
// ═══════════════════════════════════════════

/**
 * Estima el costo de reparación basándose en
 * palabras clave del anuncio.
 * Enfoque principal: daño ESTÉTICO (el más común
 * y el más fácil de recuperar con ganancia).
 */
function estimateRepairs(auto) {
  const texto = `${auto.titulo} ${auto.descripcion}`.toLowerCase();

  const estetico   = detectDanoEstetico(texto);
  const mecanico   = detectDanoMecanico(texto);
  const cristales  = detectDanoCristales(texto);
  const interior   = detectDanoInterior(texto);

  const costoEstetico  = calcCostoEstetico(estetico);
  const costoMecanico  = calcCostoMecanico(mecanico);
  const costoCristales = calcCostoCristales(cristales);
  const costoInterior  = calcCostoInterior(interior);

  const costoTotal = costoEstetico + costoMecanico + costoCristales + costoInterior;

  const tipo = clasificaTipo(costoEstetico, costoMecanico);

  return {
    tipo,             // 'estetico' | 'mecanico' | 'mixto' | 'limpio'
    estetico,
    mecanico,
    cristales,
    interior,
    costoEstetico,
    costoMecanico,
    costoCristales,
    costoInterior,
    costo: costoTotal,
    resumen: buildResumen(tipo, costoTotal, estetico, mecanico),
    esRecuperable: costoTotal < 40000,
  };
}

// ── Daño estético ────────────────────────────

function detectDanoEstetico(texto) {
  const result = {
    rayones:       false,
    golpes:        false,
    hojalateria:   false,
    pintura:       false,
    oxido:         false,
    defensa:       false,
    detalle:       [],
  };

  if (/rayon|rayón|rayones|rallado|rallones/.test(texto)) {
    result.rayones = true;
    result.detalle.push('Rayones en carrocería');
  }

  if (/golpe|abollon|abollón|abollado|hundido|deformado/.test(texto)) {
    result.golpes = true;
    result.detalle.push('Golpes o abolladuras');
  }

  if (/hojalat|panel|salpicadera|cofre|tapa|costado|cuarto/.test(texto)) {
    result.hojalateria = true;
    result.detalle.push('Daño en panel o hojalatería');
  }

  if (/pintura|despintado|pintura opaca|pintura cuarteada|falta pintura/.test(texto)) {
    result.pintura = true;
    result.detalle.push('Problema de pintura');
  }

  if (/oxido|oxidado|óxido|corrosion|corrosión/.test(texto)) {
    result.oxido = true;
    result.detalle.push('Oxidación');
  }

  if (/defensa|bumper|fascia|parachoque/.test(texto)) {
    result.defensa = true;
    result.detalle.push('Defensa dañada');
  }

  result.tiene = Object.values(result)
    .filter(v => typeof v === 'boolean')
    .some(Boolean);

  return result;
}

// ── Daño mecánico ────────────────────────────

function detectDanoMecanico(texto) {
  const result = {
    motor:        false,
    transmision:  false,
    suspension:   false,
    frenos:       false,
    electrico:    false,
    ac:           false,
    detalle:      [],
  };

  if (/falla motor|problema motor|motor golpea|motor hace ruido|consume aceite|humo negro|humo azul/.test(texto)) {
    result.motor = true;
    result.detalle.push('Falla en motor');
  }

  if (/falla caja|caja automática falla|transmision|transmisión|patina|patinando/.test(texto)) {
    result.transmision = true;
    result.detalle.push('Problema de transmisión');
  }

  if (/suspension|suspensión|amortiguador|rótula|rotula|horquilla|tren delantero/.test(texto)) {
    result.suspension = true;
    result.detalle.push('Suspensión con falla');
  }

  if (/frenos|frenado|balatas|discos|tambores|freno de mano/.test(texto)) {
    result.frenos = true;
    result.detalle.push('Frenos requieren atención');
  }

  if (/electrico|eléctrico|corto|sin luz|tablero falla|falla electrica/.test(texto)) {
    result.electrico = true;
    result.detalle.push('Falla eléctrica');
  }

  if (/sin aire|ac no enfria|aire no funciona|sin ac|clima no funciona/.test(texto)) {
    result.ac = true;
    result.detalle.push('Aire acondicionado sin funcionar');
  }

  result.tiene = Object.values(result)
    .filter(v => typeof v === 'boolean')
    .some(Boolean);

  return result;
}

// ── Cristales ────────────────────────────────

function detectDanoCristales(texto) {
  const result = { dano: false, detalle: [] };

  if (/parabrisas|parabrisas roto|parabrisas estrellado|parabrisas rajado/.test(texto)) {
    result.dano = true;
    result.detalle.push('Parabrisas dañado');
  }

  if (/cristal roto|vidrio roto|ventana rota|luna rota/.test(texto)) {
    result.dano = true;
    result.detalle.push('Cristal roto');
  }

  return result;
}

// ── Interior ─────────────────────────────────

function detectDanoInterior(texto) {
  const result = { dano: false, detalle: [] };

  if (/tapiceria|tapicería|asiento roto|tapizado|interior sucio|interior dañado/.test(texto)) {
    result.dano = true;
    result.detalle.push('Tapicería dañada');
  }

  if (/tablero roto|tablero dañado|plasticos rotos|plásticos rotos/.test(texto)) {
    result.dano = true;
    result.detalle.push('Plásticos interiores dañados');
  }

  return result;
}

// ── Cálculo de costos ────────────────────────

function calcCostoEstetico(e) {
  let costo = 0;
  if (e.rayones)     costo += 2500;
  if (e.golpes)      costo += 5000;
  if (e.hojalateria) costo += 6000;
  if (e.pintura)     costo += 4000;
  if (e.oxido)       costo += 3500;
  if (e.defensa)     costo += 3000;
  return costo;
}

function calcCostoMecanico(m) {
  let costo = 0;
  if (m.motor)       costo += 15000;
  if (m.transmision) costo += 12000;
  if (m.suspension)  costo += 5000;
  if (m.frenos)      costo += 3000;
  if (m.electrico)   costo += 4000;
  if (m.ac)          costo += 4500;
  return costo;
}

function calcCostoCristales(c) {
  return c.dano ? 4500 : 0;
}

function calcCostoInterior(i) {
  return i.dano ? 3500 : 0;
}

// ── Clasificación de tipo ────────────────────

function clasificaTipo(costoEstetico, costoMecanico) {
  if (costoEstetico === 0 && costoMecanico === 0) return 'limpio';
  if (costoMecanico === 0)  return 'estetico';
  if (costoEstetico === 0)  return 'mecanico';
  return 'mixto';
}

// ── Resumen ──────────────────────────────────

function buildResumen(tipo, costoTotal, estetico, mecanico) {
  const iconos = {
    limpio:   '✅ Sin daños detectados',
    estetico: '🎨 Daño estético',
    mecanico: '🔧 Daño mecánico',
    mixto:    '⚠️ Daño mixto (estético + mecánico)',
  };

  const detalles = [
    ...estetico.detalle,
    ...mecanico.detalle,
  ].join(', ') || 'Sin detalles específicos';

  return `${iconos[tipo]} — $${costoTotal.toLocaleString('es-MX')} — ${detalles}`;
}

module.exports = { estimateRepairs };
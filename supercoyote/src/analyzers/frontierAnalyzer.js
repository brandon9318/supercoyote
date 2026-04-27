// ═══════════════════════════════════════════
// super-coyote — Analizador de autos fronterizos
// ═══════════════════════════════════════════

/**
 * Calcula si vale la pena nacionalizar un auto americano
 * y el costo completo del proceso.
 *
 * Solo aplica cuando legalAnalyzer detecta tipo 'americano'.
 */
function analyzeFrontier(auto, vehiculo, legal, prices) {

  // Si no es americano, no aplica
  if (legal?.tipo !== 'americano') {
    return { aplica: false, resumen: 'No es vehículo fronterizo' };
  }

  const anio         = vehiculo?.anio || 2010;
  const esSalvage    = legal?.tipo === 'salvage';
  const esElegible   = checkElegibilidad(anio, esSalvage, vehiculo);

  if (!esElegible.elegible) {
    return {
      aplica:    true,
      elegible:  false,
      razon:     esElegible.razon,
      resumen:   `🚫 No elegible: ${esElegible.razon}`,
    };
  }

  const costoNacionalizacion = calcCostoNacionalizacion(auto, vehiculo, anio);
  const costoTotal           = auto.precio + costoNacionalizacion.total;
  const valorMercadoMX       = prices?.valorMercado || 0;
  const gananciaEstimada     = valorMercadoMX - costoTotal - (prices?.costoReparacion || 0);
  const roi                  = valorMercadoMX > 0
    ? Math.round((gananciaEstimada / costoTotal) * 100)
    : 0;

  const valelapena = gananciaEstimada > 20000 && roi > 15;

  return {
    aplica:              true,
    elegible:            true,
    anio,
    costoNacionalizacion,
    costoTotal,
    valorMercadoMX,
    gananciaEstimada,
    roi,
    valelapena,
    pasos:               getPasos(),
    resumen:             buildResumen(valelapena, costoNacionalizacion.total, gananciaEstimada, roi),
  };
}

// ── Elegibilidad ─────────────────────────────

function checkElegibilidad(anio, esSalvage, vehiculo) {
  const anioActual = new Date().getFullYear();
  const edad       = anioActual - anio;

  // Salvage title — muy problemático
  if (esSalvage) {
    return { elegible: false, razon: 'Título salvage no se puede nacionalizar fácilmente' };
  }

  // Autos muy viejos (más de 25 años pueden entrar como clásicos pero es otro proceso)
  if (edad > 25) {
    return { elegible: false, razon: `Auto de ${anio} tiene ${edad} años — proceso diferente` };
  }

  // Autos muy nuevos (menos de 5 años — impuesto muy alto)
  if (edad < 5) {
    return {
      elegible: true,
      razon:    `Auto nuevo (${edad} años) — impuesto de importación muy alto`,
      advertencia: true,
    };
  }

  // Marcas no elegibles para decreto (algunas europeas/asiáticas de lujo)
  const marca = (vehiculo?.marca || '').toLowerCase();
  if (/ferrari|lamborghini|rolls|bentley|maserati/.test(marca)) {
    return { elegible: false, razon: 'Marca de lujo — proceso de importación diferente' };
  }

  return { elegible: true, razon: 'Cumple requisitos básicos' };
}

// ── Costo de nacionalización ─────────────────

function calcCostoNacionalizacion(auto, vehiculo, anio) {
  const anioActual = new Date().getFullYear();
  const edad       = anioActual - anio;
  const precio     = auto.precio || 0;

  // ── Pedimento / trámite aduanal ──
  // Varía según valor del auto y agente aduanal
  const pedimento = calcPedimento(precio, edad);

  // ── IVA (16% sobre valor en aduana) ──
  const valorAduana = precio * 0.85; // valor comercial ajustado
  const iva         = Math.round(valorAduana * 0.16);

  // ── ISAN (Impuesto sobre automóviles nuevos) ──
  // Solo aplica a autos de menos de 10 años
  const isan = edad < 10 ? calcISAN(precio) : 0;

  // ── Derecho de trámite aduanero (DTA) ──
  const dta = Math.round(valorAduana * 0.008); // 0.8% del valor

  // ── Verificación y placas MX ──
  const verificacionPlacas = 4500;

  // ── Agente aduanal / gestor ──
  const gestor = 5000;

  // ── Tenencia primer año (estimada) ──
  const tenencia = calcTenencia(precio);

  // ── Transporte a frontera si aplica ──
  const transporte = 0; // se calcula en logística

  const total = pedimento + iva + isan + dta + verificacionPlacas + gestor + tenencia;

  return {
    pedimento,
    iva,
    isan,
    dta,
    verificacionPlacas,
    gestor,
    tenencia,
    transporte,
    total,
    desglose: buildDesglose({ pedimento, iva, isan, dta, verificacionPlacas, gestor, tenencia }),
  };
}

function calcPedimento(precio, edad) {
  // Impuesto de importación: depende del TLCAN/T-MEC
  // Autos de origen USA/Canadá pueden entrar a tasa preferencial
  // Aprox 5-10% del valor comercial
  if (edad >= 10) return Math.round(precio * 0.05);
  if (edad >= 7)  return Math.round(precio * 0.07);
  return Math.round(precio * 0.10);
}

function calcISAN(precio) {
  // ISAN progresivo — solo autos relativamente nuevos
  if (precio <= 150000) return 0;
  if (precio <= 250000) return Math.round(precio * 0.02);
  if (precio <= 400000) return Math.round(precio * 0.05);
  return Math.round(precio * 0.08);
}

function calcTenencia(precio) {
  // Estimación de tenencia primer año (varía por estado)
  if (precio <= 100000) return 1500;
  if (precio <= 200000) return 3000;
  if (precio <= 350000) return 5500;
  return 8000;
}

function buildDesglose(items) {
  return Object.entries(items)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `${k}: $${v.toLocaleString('es-MX')}`)
    .join(' | ');
}

// ── Pasos del proceso ────────────────────────

function getPasos() {
  return [
    '1. Verificar número de serie (VIN) no reportado',
    '2. Contratar agente aduanal en ciudad fronteriza',
    '3. Cruzar el auto con pedimento en aduana',
    '4. Pagar impuestos: IVA + pedimento + DTA',
    '5. Obtener factura mexicana del agente aduanal',
    '6. Tramitar placas y verificación en estado destino',
    '7. Tramitar tenencia si aplica',
  ];
}

// ── Resumen ──────────────────────────────────

function buildResumen(valelapena, costoNac, ganancia, roi) {
  const icono = valelapena ? '✅' : '⚠️';
  const decision = valelapena
    ? 'VALE LA PENA nacionalizar'
    : 'NO vale la pena con estos números';

  return `${icono} ${decision} — ` +
         `Costo nac. $${costoNac.toLocaleString('es-MX')} — ` +
         `Ganancia est. $${ganancia.toLocaleString('es-MX')} — ` +
         `ROI ${roi}%`;
}

module.exports = { analyzeFrontier };
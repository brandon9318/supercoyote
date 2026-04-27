// ═══════════════════════════════════════════
// super-coyote — Analizador de precio de mercado
// ═══════════════════════════════════════════

/**
 * Estima el valor real de mercado de un auto
 * basándose en modelo, año, kilometraje y condición.
 * Devuelve precio estimado de compra y venta.
 */
function analyzePrices(auto, vehiculo) {
  const { precio } = auto;
  const { marca, modelo, anio, km, condicion } = vehiculo;

  // Valor base según segmento
  const valorBase = getValorBase(marca, modelo, anio);

  // Ajustes por factores
  const ajusteKm        = getAjusteKm(km);
  const ajusteCondicion = getAjusteCondicion(condicion);
  const ajusteAnio      = getAjusteAnio(anio);

  // Valor estimado de mercado
  const valorMercado = Math.round(
    valorBase * ajusteKm * ajusteCondicion * ajusteAnio
  );

  // Precio máximo que deberías pagar para tener margen
  const precioMaxCompra = Math.round(valorMercado * 0.78);

  // Precio realista de venta rápida
  const precioVentaRapida = Math.round(valorMercado * 0.93);

  // Precio de venta normal (con tiempo)
  const precioVentaNormal = Math.round(valorMercado * 1.00);

  // ¿El precio publicado está por debajo del mercado?
  const descuentoVsMercado = Math.round(
    ((valorMercado - precio) / valorMercado) * 100
  );

  const estaBarato = precio <= precioMaxCompra;

  return {
    valorMercado,
    precioMaxCompra,
    precioVentaRapida,
    precioVentaNormal,
    descuentoVsMercado,   // % por debajo del mercado (positivo = barato)
    estaBarato,
    resumen: estaBarato
      ? `Precio ${descuentoVsMercado}% bajo mercado ✅`
      : `Precio ${Math.abs(descuentoVsMercado)}% sobre mercado ❌`,
  };
}

// ── Tablas de referencia ─────────────────────

/**
 * Valor base en MXN según marca/segmento y año.
 * Estos son rangos aproximados ajustables en settings.
 */
function getValorBase(marca = '', modelo = '', anio = 2015) {
  const m = `${marca} ${modelo}`.toLowerCase();

  // Segmento POPULAR (Tsuru, Aveo, Atos, Beat)
  if (/tsuru|aveo|atos|beat|spark|march|attitude/.test(m)) {
    return interpolar(anio, 45000, 130000);
  }

  // Segmento COMPACTO (Versa, Vento, Jetta A4, Pointer)
  if (/versa|vento|jetta|pointer|classic|sedan/.test(m)) {
    return interpolar(anio, 70000, 200000);
  }

  // Segmento MEDIANO (Sentra, Civic, Corolla, Focus)
  if (/sentra|civic|corolla|focus|cruze|mazda3/.test(m)) {
    return interpolar(anio, 100000, 280000);
  }

  // Segmento SUV CHICA (Ecosport, Trax, HR-V, Kicks)
  if (/ecosport|trax|hrv|hr-v|kicks|tracker/.test(m)) {
    return interpolar(anio, 150000, 380000);
  }

  // Segmento SUV GRANDE (Tiguan, RAV4, CRV, Tucson)
  if (/tiguan|rav4|cr-v|crv|tucson|equinox|escape/.test(m)) {
    return interpolar(anio, 200000, 500000);
  }

  // Segmento PICKUP (Frontier, Ranger, Hilux, Tacoma)
  if (/frontier|ranger|hilux|tacoma|colorado|silverado|f-150|f150/.test(m)) {
    return interpolar(anio, 180000, 600000);
  }

  // Default: segmento desconocido, valor conservador
  return interpolar(anio, 80000, 200000);
}

/**
 * Interpola el valor base entre min (año 2005) y max (año 2024)
 */
function interpolar(anio, min, max) {
  const desde = 2005;
  const hasta = 2024;
  const factor = Math.min(Math.max((anio - desde) / (hasta - desde), 0), 1);
  return Math.round(min + factor * (max - min));
}

/**
 * Ajuste por kilometraje.
 * Cada 10k km sobre 60k resta ~2%
 */
function getAjusteKm(km = 80000) {
  if (km <= 30000)  return 1.10;  // muy bajo km = premium
  if (km <= 60000)  return 1.00;  // rango normal
  if (km <= 100000) return 0.92;
  if (km <= 150000) return 0.82;
  if (km <= 200000) return 0.70;
  return 0.58;                    // más de 200k = depreciación fuerte
}

/**
 * Ajuste por condición declarada o inferida
 */
function getAjusteCondicion(condicion = 'regular') {
  const tabla = {
    excelente: 1.10,
    bueno:     1.00,
    regular:   0.88,
    malo:      0.72,
    partes:    0.40,
  };
  return tabla[condicion?.toLowerCase()] ?? 0.88;
}

/**
 * Penalización extra por antigüedad (autos muy viejos)
 */
function getAjusteAnio(anio = 2015) {
  const edad = new Date().getFullYear() - anio;
  if (edad <= 3)  return 1.00;
  if (edad <= 6)  return 0.97;
  if (edad <= 10) return 0.93;
  if (edad <= 15) return 0.87;
  return 0.80;
}

module.exports = { analyzePrices };
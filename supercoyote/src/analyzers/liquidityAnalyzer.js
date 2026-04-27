// ═══════════════════════════════════════════
// super-coyote — Analizador de liquidez
// ═══════════════════════════════════════════

/**
 * Estima qué tan rápido se puede vender el auto.
 * Esto afecta directamente la ganancia por día
 * y el uso eficiente del capital.
 *
 * Velocidades: 'rapido' | 'medio' | 'lento'
 */
function analyzeLiquidity(auto, vehiculo, prices) {
  const texto = `${auto.titulo} ${auto.descripcion}`.toLowerCase();

  const demanda       = getDemanda(vehiculo);
  const factorPrecio  = getFactorPrecio(auto.precio, prices);
  const factorLegal   = getFactorLegal(texto);
  const factorCondicion = getFactorCondicion(vehiculo.condicion);
  const factorZona    = getFactorZona(auto.ciudadRaw);

  // Score de liquidez 0-100
  const score = Math.min(Math.max(
    demanda + factorPrecio + factorLegal + factorCondicion + factorZona,
    0
  ), 100);

  const velocidad     = getVelocidad(score);
  const diasEstimados = getDiasEstimados(velocidad, vehiculo);
  const gananciaDia   = calcGananciaDia(prices, diasEstimados);

  return {
    score,
    velocidad,           // 'rapido' | 'medio' | 'lento'
    diasEstimados,       // días estimados para vender
    gananciaDia,         // ganancia diaria estimada (MXN)
    factores: {
      demanda,
      factorPrecio,
      factorLegal,
      factorCondicion,
      factorZona,
    },
    resumen: buildResumen(velocidad, diasEstimados, gananciaDia),
  };
}

// ── Demanda base por tipo/modelo ─────────────

function getDemanda(vehiculo) {
  if (!vehiculo) return 30;

  const modelo = (vehiculo.modelo || '').toLowerCase();
  const tipo   = (vehiculo.tipo   || '').toLowerCase();

  // Alta demanda — se venden en días
  if (/tsuru|aveo|versa|jetta|sentra|corolla|civic|beat|spark/.test(modelo))
    return 40;

  // Demanda media-alta
  if (/vento|focus|mazda3|accent|rio|yaris|march|pointer/.test(modelo))
    return 30;

  // SUV siempre tienen buena demanda
  if (tipo === 'suv')
    return 35;

  // Pickups — demanda muy alta en norte de México
  if (tipo === 'pickup')
    return 38;

  // Vans — demanda baja
  if (tipo === 'van')
    return 15;

  // Lujo — mercado pequeño = lento
  if (/bmw|mercedes|audi|cadillac|lincoln/.test(modelo))
    return 10;

  return 25; // default
}

// ── Factor precio vs mercado ─────────────────

function getFactorPrecio(precio, prices) {
  if (!prices || !prices.valorMercado) return 0;

  const pct = ((prices.valorMercado - precio) / prices.valorMercado) * 100;

  if (pct >= 20) return 25;  // muy barato = vuela
  if (pct >= 10) return 15;
  if (pct >= 5)  return 8;
  if (pct >= 0)  return 3;
  if (pct < 0)   return -10; // caro = se tarda
  return 0;
}

// ── Factor legal ─────────────────────────────

function getFactorLegal(texto) {
  if (/factura original|factura mexicana|con factura|papeles en orden/.test(texto))
    return 15;   // con papeles = venta fácil

  if (/decreto|regularizado/.test(texto))
    return 5;

  if (/americano|importado|sin nacionalizar/.test(texto))
    return -15;  // sin nacionalizar = mercado reducido

  if (/sin papeles|sin factura/.test(texto))
    return -25;  // muy difícil de vender legalmente

  return 0;
}

// ── Factor condición ─────────────────────────

function getFactorCondicion(condicion = 'regular') {
  const tabla = {
    excelente: 15,
    bueno:     8,
    regular:   0,
    malo:      -15,
    partes:    -30,
  };
  return tabla[condicion] ?? 0;
}

// ── Factor zona geográfica ───────────────────

function getFactorZona(ciudadRaw = '') {
  const ciudad = ciudadRaw.toLowerCase();

  // Ciudades grandes = más compradores
  if (/monterrey|guadalajara|ciudad de mexico|cdmx|tijuana|puebla/.test(ciudad))
    return 10;

  // Ciudades medianas
  if (/saltillo|torreon|chihuahua|hermosillo|culiacan|leon/.test(ciudad))
    return 5;

  // Ciudades pequeñas = mercado reducido
  return 0;
}

// ── Velocidad de venta ───────────────────────

function getVelocidad(score) {
  if (score >= 65) return 'rapido';
  if (score >= 35) return 'medio';
  return 'lento';
}

// ── Días estimados para vender ───────────────

function getDiasEstimados(velocidad, vehiculo) {
  const tipo = (vehiculo?.tipo || 'sedan').toLowerCase();

  const tabla = {
    rapido: { sedan: 7,  hatchback: 8,  suv: 10, pickup: 8,  van: 20 },
    medio:  { sedan: 18, hatchback: 20, suv: 22, pickup: 15, van: 35 },
    lento:  { sedan: 40, hatchback: 45, suv: 40, pickup: 30, van: 60 },
  };

  return tabla[velocidad]?.[tipo] ?? tabla[velocidad]?.sedan ?? 20;
}

// ── Ganancia por día ─────────────────────────

function calcGananciaDia(prices, dias) {
  if (!prices?.ganancia || !dias || dias === 0) return null;
  return Math.round(prices.ganancia / dias);
}

// ── Resumen ──────────────────────────────────

function buildResumen(velocidad, dias, gananciaDia) {
  const iconos = {
    rapido: '⚡',
    medio:  '🕐',
    lento:  '🐢',
  };

  const labels = {
    rapido: 'Venta rápida',
    medio:  'Venta normal',
    lento:  'Venta lenta',
  };

  const gdStr = gananciaDia
    ? ` — $${gananciaDia.toLocaleString('es-MX')}/día`
    : '';

  return `${iconos[velocidad]} ${labels[velocidad]} — ` +
         `~${dias} días${gdStr}`;
}

module.exports = { analyzeLiquidity };
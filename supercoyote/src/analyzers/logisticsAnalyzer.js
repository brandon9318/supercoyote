// ═══════════════════════════════════════════
// super-coyote — Analizador de logística
// ═══════════════════════════════════════════

const { BASE_CITY, MAX_KM_TO_DRIVE } = require('../config/settings');

/**
 * Decide cómo traer el auto y cuánto cuesta.
 * Modos: 'manejar' | 'madrina' | 'no_aplica'
 */
function analyzeLogistics(auto, vehiculo, legal) {
  const texto    = `${auto.titulo} ${auto.descripcion}`.toLowerCase();
  const ciudad   = detectCiudad(auto.ciudadRaw || texto);
  const distancia = estimaDistancia(ciudad);

  const puedeManejarse = evaluaPuedeManejarse(vehiculo, legal, texto);
  const costoMadrina   = calcCostoMadrina(distancia);
  const costoManejar   = calcCostoManejar(distancia);

  const modo = decideModo(distancia, puedeManejarse, costoMadrina, costoManejar);

  const costo = modo === 'manejar'   ? costoManejar
              : modo === 'madrina'   ? costoMadrina
              : 0;

  return {
    ciudad,
    distancia,        // km estimados desde BASE_CITY
    modo,             // 'manejar' | 'madrina' | 'no_aplica'
    puedeManejarse,
    costoManejar,
    costoMadrina,
    costo,            // costo final del modo elegido
    resumen: buildResumen(modo, ciudad, distancia, costo),
  };
}

// ── Detección de ciudad ──────────────────────

// Tabla de ciudades del norte de México (expandible)
const CIUDADES = [
  'monterrey', 'guadalupe', 'san nicolas', 'apodaca', 'escobedo',
  'santa catarina', 'juarez', 'garcia', 'linares', 'montemorelos',
  'cadereyta', 'sabinas hidalgo', 'nuevo laredo', 'laredo',
  'saltillo', 'torreon', 'chihuahua', 'ciudad juarez', 'juárez',
  'hermosillo', 'culiacan', 'mazatlan', 'durango', 'zacatecas',
  'san luis potosi', 'aguascalientes', 'leon', 'guanajuato',
  'ciudad de mexico', 'cdmx', 'mexico', 'puebla', 'queretaro',
  'tijuana', 'mexicali', 'ensenada', 'la paz', 'los mochis',
  'tampico', 'ciudad victoria', 'matamoros', 'reynosa',
];

function detectCiudad(texto) {
  const t = texto.toLowerCase();
  for (const ciudad of CIUDADES) {
    if (t.includes(ciudad)) return ciudad;
  }
  return 'desconocida';
}

// ── Distancias desde BASE_CITY (Monterrey) ───
// En km aproximados — expandir según necesidad

const DISTANCIAS_DESDE_MTY = {
  'monterrey':        0,
  'guadalupe':        8,
  'san nicolas':      10,
  'apodaca':          18,
  'escobedo':         15,
  'santa catarina':   20,
  'juarez':           25,
  'garcia':           35,
  'linares':          130,
  'montemorelos':     100,
  'cadereyta':        55,
  'sabinas hidalgo':  110,
  'nuevo laredo':     230,
  'saltillo':         85,
  'torreon':          380,
  'chihuahua':        760,
  'ciudad juarez':    1050,
  'hermosillo':       1100,
  'culiacan':         1350,
  'mazatlan':         1100,
  'durango':          700,
  'zacatecas':        600,
  'san luis potosi':  530,
  'aguascalientes':   590,
  'leon':             680,
  'guanajuato':       720,
  'ciudad de mexico': 940,
  'cdmx':             940,
  'mexico':           940,
  'puebla':           1050,
  'queretaro':        780,
  'tijuana':          2200,
  'mexicali':         2100,
  'ensenada':         2250,
  'la paz':           2500,
  'los mochis':       1400,
  'tampico':          500,
  'ciudad victoria':  340,
  'matamoros':        320,
  'reynosa':          230,
  'laredo':           240,
  'desconocida':      200, // default conservador
};

function estimaDistancia(ciudad) {
  return DISTANCIAS_DESDE_MTY[ciudad.toLowerCase()] ?? 200;
}

// ── ¿Se puede manejar? ───────────────────────

function evaluaPuedeManejarse(vehiculo, legal, texto) {
  // No se puede manejar si:
  // 1. Daño mecánico severo
  if (vehiculo?.condicion === 'malo') return false;

  // 2. No enciende
  if (/no enciende|no prende|no arranca|sin bateria|sin batería/.test(texto))
    return false;

  // 3. Sin ruedas o llantas
  if (/sin llantas|sin ruedas|sin rines/.test(texto))
    return false;

  // 4. Legal problemático (sin placas)
  if (legal?.adeudos?.placas) return false;

  // 5. Americano sin placas mexicanas
  if (legal?.tipo === 'americano') return false;

  return true;
}

// ── Costos ───────────────────────────────────

/**
 * Costo de madrina (plataforma de transporte)
 * ~$8 MXN por km + costo base de $800
 */
function calcCostoMadrina(distancia) {
  if (distancia === 0) return 0;
  const base = 800;
  const porKm = 8;
  return Math.round(base + distancia * porKm);
}

/**
 * Costo de ir a manejar:
 * gasolina (~$1.80/km ida y vuelta) + comida + tiempo
 */
function calcCostoManejar(distancia) {
  if (distancia === 0) return 0;
  const gasolina   = distancia * 1.80;  // solo ida
  const viáticos   = distancia > 100 ? 400 : 150;
  return Math.round(gasolina + viáticos);
}

// ── Decisión de modo ─────────────────────────

function decideModo(distancia, puedeManejarse, costoMadrina, costoManejar) {
  if (distancia === 0) return 'no_aplica';

  if (!puedeManejarse) return 'madrina';

  // Si está lejos del límite configurado, siempre madrina
  if (distancia > MAX_KM_TO_DRIVE) return 'madrina';

  // Si manejar sale más barato o igual, manejar
  if (costoManejar <= costoMadrina) return 'manejar';

  // Si la diferencia es menos de $500, igual manejar
  if (costoMadrina - costoManejar < 500) return 'manejar';

  return 'madrina';
}

// ── Resumen ──────────────────────────────────

function buildResumen(modo, ciudad, distancia, costo) {
  const iconos = {
    manejar:   '🚗',
    madrina:   '🚛',
    no_aplica: '📍',
  };

  const labels = {
    manejar:   'Ir manejando',
    madrina:   'Contratar madrina',
    no_aplica: 'Auto en tu ciudad',
  };

  const dist = distancia > 0 ? ` (${distancia} km)` : '';

  return `${iconos[modo]} ${labels[modo]} desde ${ciudad}${dist} — $${costo.toLocaleString('es-MX')}`;
}

module.exports = { analyzeLogistics };
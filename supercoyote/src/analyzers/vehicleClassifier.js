// ═══════════════════════════════════════════
// super-coyote — Clasificador de vehículo
// ═══════════════════════════════════════════

/**
 * Extrae marca, modelo, año, km y condición
 * desde el título y descripción del anuncio.
 * No depende de APIs externas — todo regex + tablas.
 */
function classifyVehicle(auto) {
  const texto = `${auto.titulo} ${auto.descripcion}`.toLowerCase();

  const marca    = detectMarca(texto);
  const modelo   = detectModelo(texto, marca);
  const anio     = detectAnio(texto);
  const km       = detectKm(texto);
  const condicion = detectCondicion(texto);
  const tipo     = detectTipo(texto, marca, modelo);

  return {
    marca,
    modelo,
    anio,
    km,
    condicion,
    tipo,           // sedan, suv, pickup, hatchback, etc.
    resumen: `${marca} ${modelo} ${anio} — ${km ? km + 'km' : 'km?'} — ${condicion}`,
  };
}

// ── Detección de marca ───────────────────────

const MARCAS = [
  'nissan', 'chevrolet', 'volkswagen', 'vw', 'ford', 'toyota',
  'honda', 'hyundai', 'kia', 'mazda', 'dodge', 'jeep', 'ram',
  'seat', 'renault', 'peugeot', 'fiat', 'mitsubishi', 'suzuki',
  'subaru', 'bmw', 'mercedes', 'audi', 'acura', 'infiniti',
  'lincoln', 'buick', 'cadillac', 'gmc', 'chrysler', 'volvo',
];

function detectMarca(texto) {
  for (const marca of MARCAS) {
    if (texto.includes(marca)) {
      // Normaliza alias
      if (marca === 'vw') return 'volkswagen';
      return marca;
    }
  }
  return 'desconocida';
}

// ── Detección de modelo ──────────────────────

const MODELOS = {
  nissan:     ['tsuru', 'versa', 'sentra', 'altima', 'maxima', 'kicks',
               'xtrail', 'x-trail', 'frontier', 'np300', 'march', 'note',
               'tiida', 'murano', 'pathfinder', 'armada'],
  chevrolet:  ['aveo', 'beat', 'spark', 'sonic', 'cruze', 'malibu',
               'equinox', 'trax', 'tracker', 'trailblazer', 'silverado',
               'colorado', 'camaro', 'blazer', 'captiva', 'epica'],
  volkswagen: ['jetta', 'vento', 'polo', 'gol', 'golf', 'tiguan',
               'passat', 'touareg', 'pointer', 'clasico', 'clásico',
               'bora', 'derby', 'crossfox', 'suran'],
  ford:       ['fiesta', 'focus', 'fusion', 'mustang', 'escape',
               'edge', 'explorer', 'expedition', 'ranger', 'f-150',
               'f150', 'bronco', 'maverick', 'territory'],
  toyota:     ['corolla', 'camry', 'yaris', 'avanza', 'rush',
               'rav4', 'highlander', '4runner', 'tacoma', 'tundra',
               'prius', 'sienna', 'sequoia', 'land cruiser'],
  honda:      ['civic', 'accord', 'fit', 'hrv', 'hr-v', 'crv',
               'cr-v', 'pilot', 'ridgeline', 'odyssey', 'insight'],
  hyundai:    ['atos', 'i10', 'accent', 'elantra', 'sonata',
               'tucson', 'santa fe', 'creta', 'ioniq', 'kona', 'venue'],
  kia:        ['picanto', 'rio', 'forte', 'optima', 'sportage',
               'sorento', 'telluride', 'stinger', 'soul', 'seltos'],
  mazda:      ['mazda2', 'mazda3', 'mazda6', 'cx-3', 'cx3',
               'cx-5', 'cx5', 'cx-9', 'cx9', 'bt-50', 'mx-5'],
  dodge:      ['attitude', 'neon', 'dart', 'charger', 'challenger',
               'durango', 'journey', 'grand caravan', 'ram 700'],
  jeep:       ['compass', 'renegade', 'cherokee', 'grand cherokee',
               'wrangler', 'gladiator', 'commander'],
  seat:       ['ibiza', 'leon', 'ateca', 'arona', 'tarraco', 'toledo'],
  renault:    ['logan', 'sandero', 'duster', 'kwid', 'stepway',
               'koleos', 'fluence', 'clio', 'kangoo'],
};

function detectModelo(texto, marca) {
  const lista = MODELOS[marca] || [];
  for (const modelo of lista) {
    if (texto.includes(modelo)) return modelo;
  }

  // Fallback: busca palabra después de la marca
  const idx = texto.indexOf(marca);
  if (idx !== -1) {
    const palabras = texto.slice(idx + marca.length).trim().split(/\s+/);
    if (palabras[0] && palabras[0].length > 2) return palabras[0];
  }

  return 'desconocido';
}

// ── Detección de año ─────────────────────────

function detectAnio(texto) {
  // Busca 4 dígitos entre 1990 y el año actual + 1
  const anioActual = new Date().getFullYear();
  const matches = texto.match(/\b(19[9]\d|20[0-2]\d)\b/g);

  if (!matches) return null;

  // Filtra años válidos y toma el más reciente plausible
  const validos = matches
    .map(Number)
    .filter(a => a >= 1990 && a <= anioActual + 1);

  if (!validos.length) return null;

  // Si hay varios, prefiere el más alto (año del auto, no del km)
  return Math.max(...validos);
}

// ── Detección de kilometraje ─────────────────

function detectKm(texto) {
  // Patrones: "120,000 km", "120000km", "120 mil km", "120k km"
  const patron1 = texto.match(/(\d[\d,\.]+)\s*km/);
  const patron2 = texto.match(/(\d+)\s*mil\s*km/);
  const patron3 = texto.match(/(\d+)k\s*km/);

  if (patron2) return parseInt(patron2[1]) * 1000;
  if (patron3) return parseInt(patron3[1]) * 1000;
  if (patron1) {
    const n = parseFloat(patron1[1].replace(/,/g, ''));
    // Si viene en miles (ej: 120.5 → probablemente 120,500)
    if (n < 1000) return Math.round(n * 1000);
    return Math.round(n);
  }

  return null; // No detectado
}

// ── Detección de condición ───────────────────

function detectCondicion(texto) {
  if (/excelente|perfecto|impecable|como nuevo|0 detalles/.test(texto))
    return 'excelente';
  if (/buen estado|bien cuidado|bonito|sin detalles/.test(texto))
    return 'bueno';
  if (/detalles est|rayones|golpe peque|detalle de|le falta/.test(texto))
    return 'regular';
  if (/chocado|accidentado|golpeado|da.ado|no funciona|falla/.test(texto))
    return 'malo';
  return 'regular'; // default conservador
}

// ── Detección de tipo de vehículo ────────────

function detectTipo(texto, marca, modelo) {
  if (/pickup|camioneta|doble cabina|np300|frontier|ranger|hilux|tacoma|f-150|f150|silverado|colorado/.test(texto + modelo))
    return 'pickup';
  if (/suv|crossover|rav4|tiguan|tucson|equinox|cx-5|cr-v|sportage|xtrail|x-trail|ecosport|trax/.test(texto + modelo))
    return 'suv';
  if (/hatchback|5 puertas|cinco puertas|aveo|beat|spark|polo|golf|fiesta|yaris|march/.test(texto + modelo))
    return 'hatchback';
  if (/sedan|4 puertas|cuatro puertas|versa|jetta|sentra|corolla|civic/.test(texto + modelo))
    return 'sedan';
  if (/van|minivan|urvan|caravan|odyssey|sienna/.test(texto + modelo))
    return 'van';
  return 'sedan'; // default
}

module.exports = { classifyVehicle };
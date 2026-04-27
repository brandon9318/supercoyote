// ═══════════════════════════════════════════
// super-coyote — Analizador de vendedor
// ═══════════════════════════════════════════

function analyzeSeller(auto) {
  const texto = `${auto.titulo} ${auto.descripcion}`.toLowerCase();

  const tipo             = detectTipoVendedor(texto);
  const urgencia         = detectUrgencia(texto);
  const disponibilidad   = detectDisponibilidad(texto);
  const señalesPositivas = detectSeñalesPositivas(texto);
  const señalesNegativas = detectSeñalesNegativas(texto);
  const score            = calcSellerScore(tipo, urgencia, señalesPositivas, señalesNegativas);

  return {
    tipo,
    urgencia,
    disponibilidad,
    señalesPositivas,
    señalesNegativas,
    score,
    resumen: buildResumen(tipo, urgencia, score),
  };
}

// ── Tipo de vendedor ─────────────────────────

function detectTipoVendedor(texto) {
  if (/lote|agencia|distribuidora|distribuidor|autos seminuevos|seminuevos|carros en venta|tenemos varios|gran variedad|financiamiento disponible|credito disponible|crédito disponible|aceptamos su auto|aceptamos tu auto|somos distribuidores/.test(texto))
    return 'lote';

  if (/vendo mi auto|vendo mi carro|es mio|es mío|lo compré|lo compre|lo usé|lo use|familiar|unico dueño|único dueño|dueño directo|dueño unico|soy el dueño|soy dueño|particular|uso personal/.test(texto))
    return 'particular';

  return 'particular';
}

// ── Urgencia ─────────────────────────────────

function detectUrgencia(texto) {
  let puntos = 0;

  const señalesAlta = [
    'urgente', 'urge', 'necesito vender', 'vendo rapido',
    'vendo rápido', 'necesito el dinero', 'por necesidad',
    'me voy del pais', 'me voy del país', 'emigro', 'emigrando',
    'cambio de trabajo', 'cambio de ciudad', 'me urge el dinero',
    'liquidación', 'liquidacion', 'remato', 'remate',
  ];

  const señalesMedia = [
    'negociable', 'precio a tratar', 'acepto oferta',
    'escucho ofertas', 'doy facilidades', 'trato directo',
    'precio reducido', 'bajé el precio', 'baje el precio',
    'precio especial', 'oportunidad', 'ganga',
  ];

  for (const s of señalesAlta)  { if (texto.includes(s)) puntos += 3; }
  for (const s of señalesMedia) { if (texto.includes(s)) puntos += 1; }

  if (puntos >= 5) return 'alta';
  if (puntos >= 2) return 'media';
  return 'baja';
}

// ── Disponibilidad ───────────────────────────

function detectDisponibilidad(texto) {
  const result = {
    inmediata:      false,
    finesDeSemana:  false,
    conCita:        false,
    detalle:        '',
  };

  if (/disponible hoy|entrego hoy|puede verse hoy|listo para entregar|disponible de inmediato|al momento/.test(texto)) {
    result.inmediata = true;
    result.detalle   = 'Disponible de inmediato';
    return result;
  }

  if (/fines de semana|fin de semana|sabados|sábados|domingos/.test(texto)) {
    result.finesDeSemana = true;
    result.detalle       = 'Disponible fines de semana';
    return result;
  }

  if (/con cita|previa cita|llamar antes|llamame|llámame|agendar visita|coordinar visita/.test(texto)) {
    result.conCita = true;
    result.detalle = 'Requiere cita previa';
    return result;
  }

  result.detalle = 'No especifica disponibilidad';
  return result;
}

// ── Señales positivas ────────────────────────

function detectSeñalesPositivas(texto) {
  const señales = [];

  if (/factura|con papeles|documentos completos/.test(texto))
    señales.push('✅ Menciona documentos');

  if (/unico dueño|único dueño|primer dueño/.test(texto))
    señales.push('✅ Único dueño');

  if (/servicio al corriente|mantenimiento al dia|mantenimiento al día/.test(texto))
    señales.push('✅ Mantenimiento al corriente');

  if (/acepta verificacion|acepta revisión|puedes revisar|puede revisarlo/.test(texto))
    señales.push('✅ Acepta revisión mecánica');

  if (/precio fijo|precio justo|precio real/.test(texto))
    señales.push('✅ Precio definido');

  if (/fotos reales|fotos del auto|las fotos son del auto/.test(texto))
    señales.push('✅ Fotos reales del vehículo');

  return señales;
}

// ── Señales negativas ────────────────────────

function detectSeñalesNegativas(texto) {
  const señales = [];

  if (/no acepta revisión|no acepta revision|no se puede revisar/.test(texto))
    señales.push('⚠️ No acepta revisión mecánica');

  if (/solo whatsapp|solo por mensaje|no llames/.test(texto))
    señales.push('⚠️ Solo acepta mensajes (evasivo)');

  if (/precio no negociable|no negociable|precio fijo no bajo/.test(texto))
    señales.push('⚠️ No negocia precio');

  if (/trato rapido|trato rápido|cierre rapido|cierre rápido/.test(texto))
    señales.push('⚠️ Presiona para cerrar rápido');

  if (/pago adelantado|deposito para apartar|depósito para apartar/.test(texto))
    señales.push('🚨 Pide depósito/adelanto (posible fraude)');

  if (/no tiene factura|sin papeles|sin documentos/.test(texto))
    señales.push('🚨 Sin documentos');

  return señales;
}

// ── Score del vendedor ───────────────────────

function calcSellerScore(tipo, urgencia, positivas, negativas) {
  let score = 50;

  if (tipo === 'particular') score += 10;
  if (tipo === 'lote')       score -= 5;

  if (urgencia === 'alta')   score += 20;
  if (urgencia === 'media')  score += 10;

  score += positivas.length * 5;
  score -= negativas.length * 8;

  const tieneFraude = negativas.some(s => s.includes('🚨'));
  if (tieneFraude) score -= 25;

  return Math.min(Math.max(score, 0), 100);
}

// ── Resumen ──────────────────────────────────

function buildResumen(tipo, urgencia, score) {
  const iconoTipo = {
    particular:  '👤',
    lote:        '🏢',
    agencia:     '🏬',
    desconocido: '❓',
  };

  const iconoUrgencia = {
    alta:  '🔥',
    media: '⏳',
    baja:  '😴',
  };

  return `${iconoTipo[tipo]} ${tipo} — ` +
         `Urgencia ${iconoUrgencia[urgencia]} ${urgencia} — ` +
         `Score vendedor: ${score}/100`;
}

module.exports = { analyzeSeller };
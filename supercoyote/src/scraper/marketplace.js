// ═══════════════════════════════════════════
// super-coyote — Scraper de Facebook Marketplace
// ═══════════════════════════════════════════

const { chromium } = require('playwright');
const axios = require('axios');
const cheerio = require('cheerio');
const { MARKETPLACE_URL } = require('../config/settings');

/**
 * Extrae listings de vehículos desde Facebook Marketplace.
 * Devuelve array de objetos crudos listos para normalizar.
 */
async function scrapeMarketplace() {
  console.log('[Scraper] Iniciando navegador...');

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ' +
      'AppleWebKit/537.36 (KHTML, like Gecko) ' +
      'Chrome/120.0.0.0 Safari/537.36',
    locale: 'es-MX',
    timezoneId: 'America/Monterrey',
  });

  const page = await context.newPage();

  // Bloquea imágenes y fuentes para ir más rápido
  await page.route('**/*', (route) => {
    const type = route.request().resourceType();
    if (['image', 'font', 'media'].includes(type)) {
      route.abort();
    } else {
      route.continue();
    }
  });

  let listings = [];

  try {
    console.log('[Scraper] Navegando a Marketplace...');
    await page.goto(MARKETPLACE_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    // Espera a que carguen las tarjetas
    await page.waitForSelector('[aria-label="Colección de Marketplace"]', {
      timeout: 15000,
    }).catch(() => {
      console.warn('[Scraper] Selector principal no encontrado, intentando alternativo...');
    });

    // Scroll para cargar más resultados
    await autoScroll(page, 4);

    // Extrae los datos de cada tarjeta
    listings = await page.evaluate(() => {
      const cards = document.querySelectorAll('a[href*="/marketplace/item/"]');
      const results = [];

      cards.forEach((card) => {
        try {
          const link  = card.href || '';
          const imgs  = card.querySelectorAll('img');
          const texts = card.querySelectorAll('span');

          // Recolecta todos los textos visibles de la tarjeta
          const allTexts = [...texts]
            .map(s => s.innerText?.trim())
            .filter(Boolean);

          // Heurística: primer texto largo = título
          const titulo = allTexts.find(t => t.length > 5 && !/^\$/.test(t)) || '';

          // Primer texto que empiece con $ = precio
          const precioRaw = allTexts.find(t => /\$|pesos|mxn/i.test(t)) || '';

          // Último texto = ciudad aproximada
          const ciudad = allTexts[allTexts.length - 1] || '';

          // Imagen principal
          const imagen = imgs[0]?.src || '';

          if (link && titulo) {
            results.push({ link, titulo, precioRaw, ciudad, imagen, fecha: '' });
          }
        } catch {
          // Si una tarjeta falla, la saltamos
        }
      });

      // Elimina duplicados por link
      const seen = new Set();
      return results.filter(r => {
        if (seen.has(r.link)) return false;
        seen.add(r.link);
        return true;
      });
    });

    console.log(`[Scraper] ${listings.length} listings encontrados`);

    // Enriquece cada listing con datos del detalle (opcional pero potente)
    // Solo toma los primeros 10 para no saturar
    const enriched = [];
    for (const item of listings.slice(0, 10)) {
      const detail = await scrapeDetail(page, item.link);
      enriched.push({ ...item, ...detail });
      await randomWait(800, 1800);
    }

    return enriched;

  } catch (err) {
    console.error('[Scraper] Error general:', err.message);
    return [];
  } finally {
    await browser.close();
    console.log('[Scraper] Navegador cerrado');
  }
}

/**
 * Entra al detalle de un listing para extraer
 * descripción, precio real y fecha de publicación.
 */
async function scrapeDetail(page, link) {
  try {
    await page.goto(link, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await randomWait(500, 1200);

    const detail = await page.evaluate(() => {
      const allTexts = [...document.querySelectorAll('span, div')]
        .map(el => el.innerText?.trim())
        .filter(t => t && t.length > 2);

      // Descripción: bloque más largo de texto
      const descripcion = allTexts
        .filter(t => t.length > 40)
        .sort((a, b) => b.length - a.length)[0] || '';

      // Precio: primer texto con $
      const precioRaw = allTexts.find(t => /\$[\d,]+/.test(t)) || '';

      // Fecha: busca patrones como "Publicado el 12 de enero"
      const fechaRaw = allTexts.find(t =>
        /hace \d+|ayer|hoy|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre/i.test(t)
      ) || '';

      return { descripcion, precio: precioRaw, fecha: fechaRaw };
    });

    return detail;
  } catch {
    return { descripcion: '', precio: '', fecha: '' };
  }
}

/**
 * Hace scroll automático para cargar más tarjetas.
 * @param {Page} page
 * @param {number} veces — cuántas veces hacer scroll
 */
async function autoScroll(page, veces = 3) {
  for (let i = 0; i < veces; i++) {
    await page.evaluate(() => window.scrollBy(0, window.innerHeight * 2));
    await randomWait(1000, 2000);
  }
}

/**
 * Espera un tiempo aleatorio entre min y max ms
 * para simular comportamiento humano.
 */
function randomWait(min = 500, max = 1500) {
  const ms = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Nueva implementación usando axios y cheerio
async function scrapeMarketplaceAxios() {
  try {
    const response = await axios.get(MARKETPLACE_URL);
    const $ = cheerio.load(response.data);
    const vehicles = [];

    // Selector de ejemplo: necesita ser adaptado a la estructura HTML real del marketplace
    $('.vehicle-listing').each((i, element) => {
      const title = $(element).find('.title').text().trim();
      const price = $(element).find('.price').text().trim();
      const link = $(element).find('a').attr('href');
      // Agregar más extracción de datos según sea necesario

      vehicles.push({
        title,
        price,
        link,
      });
    });
    return vehicles;
  } catch (error) {
    console.error('Error scraping marketplace:', error);
    return [];
  }
}

module.exports = { scrapeMarketplace, scrapeMarketplaceAxios };
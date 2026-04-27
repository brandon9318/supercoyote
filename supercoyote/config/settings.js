// ═══════════════════════════════════════════
// super-coyote — Configuración central
// ═══════════════════════════════════════════

module.exports = {
  telegram: {
    apiKey: 'YOUR_TELEGRAM_BOT_API_KEY',
    chatId: 'YOUR_TELEGRAM_CHAT_ID',
  },
  scraper: {
    interval: 60 * 60 * 1000, // 1 hour
    url: 'YOUR_MARKETPLACE_URL',
  },
  scoring: {
    weights: {
      vehicleClassifier: 0.2,
      legalAnalyzer: 0.15,
      priceAnalyzer: 0.25,
      repairEstimator: 0.1,
      logisticsAnalyzer: 0.05,
      negotiationAnalyzer: 0.05,
      liquidityAnalyzer: 0.1,
      sellerAnalyzer: 0.05,
      frontierAnalyzer: 0.05,
    },
    thresholds: {
      opportunity: 70,
      good: 85,
    },
  },
  database: {
    seenFilePath: './data/seen.json',
  },
};
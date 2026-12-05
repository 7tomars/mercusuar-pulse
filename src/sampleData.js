// Deterministic sample data shaped like real CMC API responses.
// Used in demo mode (no API key) so the whole pipeline can be tested offline.
// Numbers are illustrative fixtures, NOT live market data.
export const sampleGlobal = {
  data: {
    btc_dominance: 57.2,
    eth_dominance: 12.4,
    quote: { USD: { total_market_cap: 3_210_000_000_000, total_volume_24h: 118_000_000_000, total_market_cap_yesterday_percentage_change: 1.84 } },
  },
};
export const sampleFearGreed = { data: { value: 62, value_classification: "Greed", timestamp: "2026-12-04T00:00:00.000Z" } };
function coin(id, name, symbol, price, h24, d7, mcap, vol) {
  return { id, name, symbol, cmc_rank: id, quote: { USD: { price, percent_change_24h: h24, percent_change_7d: d7, market_cap: mcap, volume_24h: vol } } };
}
export const sampleListings = {
  data: [
    coin(1, "Bitcoin", "BTC", 97240, 1.9, 4.2, 1_920_000_000_000, 48_000_000_000),
    coin(2, "Ethereum", "ETH", 3420, 2.6, 6.1, 411_000_000_000, 21_000_000_000),
    coin(3, "Solana", "SOL", 138.5, -3.4, -8.9, 67_000_000_000, 3_900_000_000),
    coin(4, "Pepe", "PEPE", 0.0000182, 24.7, 41.0, 7_650_000_000, 1_450_000_000),
    coin(5, "Chainlink", "LINK", 22.4, 5.8, 9.3, 14_700_000_000, 720_000_000),
    coin(6, "Avalanche", "AVAX", 38.1, -6.2, -11.4, 15_600_000_000, 610_000_000),
  ],
};
export const sampleQuotes = { data: Object.fromEntries(sampleListings.data.map(c => [c.symbol, c])) };

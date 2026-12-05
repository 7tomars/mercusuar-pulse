// CoinMarketCap API client — Node.js stdlib only (global fetch).
// Live mode requires CMC_API_KEY in the environment. Without a key (or with
// --demo) it returns sample data in the exact shape of the real responses,
// and every call is recorded in an evidence log.
import { sampleGlobal, sampleListings, sampleQuotes, sampleFearGreed } from "./sampleData.js";

export const ENDPOINTS = {
  globalMetrics: "/v1/global-metrics/quotes/latest",
  listingsLatest: "/v1/cryptocurrency/listings/latest",
  quotesLatest: "/v1/cryptocurrency/quotes/latest",
  fearAndGreed: "/v3/fear-and-greed/latest",
};
const BASE = "https://pro-api.coinmarketcap.com";

export class CmcClient {
  constructor({ apiKey = process.env.CMC_API_KEY || "", demo = false, fetchFn = fetch } = {}) {
    this.demo = demo || !apiKey;
    this.apiKey = apiKey;
    this.fetchFn = fetchFn;
    this.evidence = [];
  }
  async #call(name, path, params = {}, sample) {
    const started = Date.now();
    if (this.demo) {
      this.evidence.push({ endpoint: path, mode: "demo", status: "sample", latencyMs: 0, at: new Date().toISOString() });
      const out = structuredClone(sample);
      if (params.symbol && out.data) { const keep = new Set(params.symbol.split(",")); out.data = Object.fromEntries(Object.entries(out.data).filter(([k]) => keep.has(k))); }
      return out;
    }
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await this.fetchFn(url, { headers: { "X-CMC_PRO_API_KEY": this.apiKey, Accept: "application/json" } });
    this.evidence.push({ endpoint: path, mode: "live", status: res.status, latencyMs: Date.now() - started, at: new Date().toISOString() });
    if (!res.ok) throw new Error(`CMC ${name} failed: HTTP ${res.status}`);
    return res.json();
  }
  globalMetrics() { return this.#call("globalMetrics", ENDPOINTS.globalMetrics, { convert: "USD" }, sampleGlobal); }
  listingsLatest(limit = 100) { return this.#call("listingsLatest", ENDPOINTS.listingsLatest, { start: 1, limit, convert: "USD", sort: "market_cap" }, sampleListings); }
  quotesLatest(symbols = ["BTC", "SOL"]) { return this.#call("quotesLatest", ENDPOINTS.quotesLatest, { symbol: symbols.join(","), convert: "USD" }, sampleQuotes); }
  // Fear & greed path must be re-verified against the live key/tier; failure is non-fatal.
  async fearAndGreed() {
    try { return await this.#call("fearAndGreed", ENDPOINTS.fearAndGreed, {}, sampleFearGreed); }
    catch { return null; }
  }
  async snapshot(symbols = ["BTC", "SOL"]) {
    const [global, listings, quotes, fearGreed] = await Promise.all([
      this.globalMetrics(), this.listingsLatest(100), this.quotesLatest(symbols), this.fearAndGreed(),
    ]);
    return { global, listings, quotes, fearGreed, evidence: this.evidence };
  }
}

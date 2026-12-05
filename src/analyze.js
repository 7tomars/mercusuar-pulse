// Deterministic analysis — every sentence is derived from API numbers by
// written rules. No LLM, no invented figures. This is what makes the agent
// reproducible and offline-testable.
export function classifyRegime(global, fearGreed) {
  const chg = global?.data?.quote?.USD?.total_market_cap_yesterday_percentage_change ?? 0;
  const fg = fearGreed?.data?.value ?? null;
  if (chg >= 5) return { regime: "Parabolic-Waspada", reason: `Total market cap +${chg.toFixed(2)}% in 24h — parabolic moves are flagged, not chased.` };
  if (chg >= 1 && (fg === null || fg >= 45)) return { regime: "Risk-On", reason: `Market cap +${chg.toFixed(2)}% 24h${fg !== null ? `, fear & greed ${fg}` : ""}.` };
  if (chg <= -2 || (fg !== null && fg < 25)) return { regime: "Risk-Off", reason: `Market cap ${chg.toFixed(2)}% 24h${fg !== null ? `, fear & greed ${fg}` : ""}.` };
  return { regime: "Netral", reason: `Market cap ${chg.toFixed(2)}% 24h${fg !== null ? `, fear & greed ${fg} (${fearGreed.data.value_classification})` : ""}.` };
}
export function explainMover(c) {
  const q = c.quote.USD;
  const volRatio = q.market_cap ? q.volume_24h / q.market_cap : 0;
  const dir = q.percent_change_24h >= 0 ? "naik" : "turun";
  const parabolic = q.percent_change_24h > 20 ? " PARABOLIC — flag waspada, bukan sinyal kejar." : "";
  return `${c.symbol} ${dir} ${Math.abs(q.percent_change_24h).toFixed(2)}% (24h), ${q.percent_change_7d >= 0 ? "+" : ""}${q.percent_change_7d.toFixed(2)}% (7d), volume/market-cap ${(volRatio * 100).toFixed(1)}%.${parabolic}`;
}
export function topMovers(listings, n = 5) {
  return [...listings.data].sort((a, b) => Math.abs(b.quote.USD.percent_change_24h) - Math.abs(a.quote.USD.percent_change_24h)).slice(0, n);
}
export function screen(listings, { minChange = -5, maxChange = 15, minVolRatio = 0.02 } = {}) {
  return listings.data.filter(c => {
    const q = c.quote.USD;
    const r = q.market_cap ? q.volume_24h / q.market_cap : 0;
    return q.percent_change_24h >= minChange && q.percent_change_24h <= maxChange && r >= minVolRatio;
  }).map(c => ({ symbol: c.symbol, change24h: +c.quote.USD.percent_change_24h.toFixed(2), volRatio: +(c.quote.USD.volume_24h / c.quote.USD.market_cap).toFixed(4), note: explainMover(c) }));
}
export function watchlistVerdicts(quotes, regime) {
  return Object.values(quotes.data).map(c => {
    const chg = c.quote.USD.percent_change_24h;
    let verdict = "PANTAU";
    if (chg <= -5 || regime.regime === "Risk-Off") verdict = "WASPADA";
    else if (chg > 20) verdict = "WASPADA-PARABOLIC";
    else if (regime.regime === "Risk-On" && chg >= 0) verdict = "TUNGGU-KONFIRMASI";
    return { symbol: c.symbol, price: c.quote.USD.price, change24h: +chg.toFixed(2), verdict, note: explainMover(c) };
  });
}
export function buildBrief(snapshot, symbols = ["BTC", "SOL"]) {
  const regime = classifyRegime(snapshot.global, snapshot.fearGreed);
  const g = snapshot.global.data;
  return {
    generatedAt: new Date().toISOString(),
    mode: snapshot.evidence?.[0]?.mode ?? "unknown",
    regime,
    global: { btcDominance: g.btc_dominance, totalMarketCapUsd: g.quote.USD.total_market_cap, marketCapChange24hPct: g.quote.USD.total_market_cap_yesterday_percentage_change },
    fearGreed: snapshot.fearGreed?.data ?? null,
    topMovers: topMovers(snapshot.listings).map(c => ({ symbol: c.symbol, note: explainMover(c) })),
    screener: screen(snapshot.listings),
    watchlist: watchlistVerdicts(snapshot.quotes, regime),
    contentHook: `Pasar hari ini: ${regime.regime}. ${regime.reason} Menurut Bos, ini hari buat masuk atau tunggu? A/B: A) Masuk bertahap B) Tunggu konfirmasi`,
    evidence: snapshot.evidence,
  };
}
export function briefToText(b) {
  const lines = [
    `MARKET BRIEF — ${b.generatedAt} [mode: ${b.mode}]`,
    `Regime: ${b.regime.regime} — ${b.regime.reason}`,
    `BTC dominance: ${b.global.btcDominance}% | Total market cap: $${(b.global.totalMarketCapUsd / 1e12).toFixed(2)}T (${b.global.marketCapChange24hPct}%)`,
    b.fearGreed ? `Fear & Greed: ${b.fearGreed.value} (${b.fearGreed.value_classification})` : `Fear & Greed: tidak tersedia`,
    ``, `Top movers:`, ...b.topMovers.map(m => `- ${m.note}`),
    ``, `Watchlist:`, ...b.watchlist.map(w => `- ${w.symbol} $${w.price} (${w.change24h}%) → ${w.verdict}`),
    ``, `Screener lolos: ${b.screener.map(s => s.symbol).join(", ") || "-"}`,
    ``, `Hook konten: ${b.contentHook}`,
    ``, `Evidence: ${b.evidence.map(e => `${e.endpoint} [${e.mode}/${e.status}]`).join(" | ")}`,
    `Bukan saran finansial — bahan edukasi.`,
  ];
  return lines.join("\n");
}

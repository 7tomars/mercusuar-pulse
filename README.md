# Mercusuar Pulse — CMC Market Brief Agent

An **AI Agents and Automation** entry for *Build with CMC: API Hackathon Round 2* (`#BuildwithCMC`).

**Live demo:** https://7tomars.web.id/mercusuar-pulse/
(GitHub Pages, served from `docs/` on the `main` branch. The page leads with a
**real live capture from 5 Dec 2026, 14:20 UTC** and keeps the sample-data
brief below it, clearly labelled, for comparison.)

Every morning, a human (or a cron job) asks the same questions: What regime is
the market in? What moved, and *why* — in numbers, not vibes? What should a
BTC/SOL watchlist do today? Mercusuar Pulse is a deterministic agent that
answers all three in one run, and drafts the hook for a daily market explainer
video. No LLM summaries, no invented figures: every sentence is derived from
CoinMarketCap API numbers by written rules, so judges can reproduce it.

## What it produces

1. **Market brief** — regime classification (Risk-On / Netral / Risk-Off /
   Parabolic-Waspada) from BTC dominance, total market-cap 24h change and
   fear & greed, with the reasoning printed next to the call.
2. **Top movers with deterministic explanations** — each mover's sentence is
   built from its actual 24h/7d change and volume/market-cap ratio; moves
   above +20% in 24h are flagged **PARABOLIC — flag, don't chase**.
3. **Screener** — listings filtered by written rules (24h change band,
   minimum volume/market-cap ratio); parabolic names are excluded by design.
4. **Watchlist verdicts (BTC/SOL by default)** — PANTAU / TUNGGU-KONFIRMASI /
   WASPADA / WASPADA-PARABOLIC from the coin's own numbers plus the regime.
5. **A content hook** — a ready-to-use A/B question for the daily MERCUSUAR
   market explainer, generated from the regime call.
6. **An evidence log** — every API call is recorded (endpoint, mode, HTTP
   status, latency, timestamp) in the output itself.

## CoinMarketCap API endpoints used (explicit)

| Endpoint | Used for |
|---|---|
| `GET /v1/global-metrics/quotes/latest` | BTC dominance, total market cap + 24h change → regime classification |
| `GET /v1/cryptocurrency/listings/latest` | Top movers + screener (volume / market-cap ratio, parabolic flag) |
| `GET /v1/cryptocurrency/quotes/latest` | BTC/SOL watchlist prices and verdicts |
| `GET /v3/fear-and-greed/latest` | Sentiment cross-check for the regime call — **VERIFIED LIVE** 5 Dec 2026: HTTP 200 on the Basic tier, `credit_count` 1 (client still treats its failure as non-fatal) |

## Run it

Requires Node.js ≥ 20. Zero dependencies — Node standard library only.

```bash
# Demo mode — no key needed, sample data in the real API response shape
node src/cli.js brief --demo
node src/cli.js brief --demo --json
node src/cli.js movers --demo
node src/cli.js screener --demo
node src/cli.js watch --demo
node src/cli.js watch --demo --symbols=BTC,SOL,ETH

# Live mode — your own key, environment only, never committed
CMC_API_KEY=your_key node src/cli.js brief

# Capture a raw snapshot (this is the evidence artefact — see below)
CMC_API_KEY=your_key node src/cli.js snapshot > evidence/snapshot.live.json

# Replay any captured snapshot deterministically — no network, no key
node src/cli.js brief   --input evidence/snapshot.live.json
node src/cli.js movers  --input evidence/snapshot.live.json --json
node src/cli.js watch   --input evidence/snapshot.live.json
```

Tests (offline, including snapshot capture → replay round-trip): `npm test`

## Proof of real API calls

The `snapshot` command saves the full raw responses plus an `evidence` array
(endpoint, `mode: "live"`, HTTP status, latency, timestamp) for every call.
Replaying that file with `--input` reproduces the brief from the captured
responses with no network access, so a judge can verify the numbers in the
brief against the captured API responses line by line. See `evidence/` for
the capture procedure.

## Evidence — live capture, 5 Dec 2026 21:20 WIB (14:20 UTC)

Captured with a real CoinMarketCap API key (Basic tier) through the secure
API-access flow. The key is only ever sent as the `X-CMC_PRO_API_KEY` request
header — it appears in **no** committed file (audited: no key pattern, no
`Authorization`/`api_key` string in the capture; the only long hex strings in
it are `token_address` values that are part of the listings payload itself).

| Endpoint | HTTP | Latency | credit_count | Response `status.timestamp` (UTC) |
|---|---|---|---|---|
| `GET /v1/global-metrics/quotes/latest` | 200 | 11,513 ms | 1 | 2026-12-05T14:20:44.871Z |
| `GET /v1/cryptocurrency/listings/latest` | 200 | 1,096 ms | 1 | 2026-12-05T14:20:45.756Z |
| `GET /v1/cryptocurrency/quotes/latest` | 200 | 889 ms | 1 | 2026-12-05T14:20:46.919Z |
| `GET /v3/fear-and-greed/latest` | 200 | 716 ms | 1 | 2026-12-05T14:20:47.779Z |

Artefacts: `evidence/snapshot.live.json` (raw responses + evidence array) and
`evidence/brief.live.json` (the brief generated from that snapshot by replay).
Headline results from the capture: regime **Risk-Off**, total market cap
$1.61T (**-13.32%** 24h), BTC dominance **54.27%**, Fear & Greed **2
(Extreme Fear)**, BTC **$43,320** (-16.48%) → WASPADA, SOL **$56.35**
(-14.03%) → WASPADA. Verify offline:

```bash
node src/cli.js brief --input evidence/snapshot.live.json
```

## API feedback (from building + the live capture, 5 Dec 2026)

What the API made possible:

- One key and one base URL cover global metrics, listings, quotes and
  sentiment — the whole brief is four calls at `credit_count` 1 each, which
  makes a daily agent cheap to run and easy to audit. The per-call
  `credit_count` in the response envelope (`status`) makes budgeting exact.
- `listings/latest` returning an array while `quotes/latest` returns an
  object keyed by symbol is a small inconsistency, but both shapes are
  documented and easy to normalise.

Where it got in the way:

- **Fear & greed lives outside the `/v1` namespace** (`/v3/fear-and-greed/latest`).
  Discovering that the sentiment endpoint is versioned differently from the
  rest of the Pro API took a separate docs hunt; a cross-reference from the
  market-data docs would help. Verified live 5 Dec 2026: it serves fine on a
  Basic-tier key (HTTP 200, `credit_count` 1) — the version split, not
  access, is the friction.
- **Field naming in global metrics is verbose**
  (`total_market_cap_yesterday_percentage_change`) — confirmed against the
  live response; a shorter alias or a field index in the docs would speed up
  first integration.
- **Hackathon Startup-tier upgrade had not landed yet (fact, dated):** the
  DoraHacks registration for this hackathon was completed on 4 Dec 2026, but
  at the last dashboard check on **5 Dec 2026, 21:11 WIB** the account still
  showed the **Basic** plan as active (Startup still offered as an upgrade).
  The build therefore ran its live capture on Basic — which worked — but
  participants watching for the promised tier may be confused about whether
  their registration registered.

## Why an agent, not a dashboard

Dashboards show numbers. This agent cross-checks four endpoints against each
other, applies explicit rules (including "parabolic = flag, don't chase"),
and emits three finished artefacts: a market brief, a watchlist verdict, and
a content hook — the exact daily workflow of the MERCUSUAR AI channel.

## Project structure

```
src/cmcClient.js     CMC API client (live + demo), evidence log
src/analyze.js       Deterministic rules: regime, movers, screener, watchlist, brief
src/loadSnapshot.js  Snapshot file loader for --input replay
src/sampleData.js    Sample responses in the real API shape (demo mode fixtures)
src/cli.js           CLI: brief | movers | screener | watch | snapshot
test/offline.test.js Offline test suite (node --test)
docs/index.html      Static demo page (GitHub Pages): live capture on top, sample brief below
evidence/            How live evidence is captured, the live capture + the brief it generated
```

## License

MIT — see `LICENSE`.

Not financial advice. Educational tooling only.

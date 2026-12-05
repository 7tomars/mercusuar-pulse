# Mercusuar Pulse — CMC Market Brief Agent

An **AI Agents and Automation** entry for *Build with CMC: API Hackathon Round 2* (`#BuildwithCMC`).

**Live demo (sample data, no key needed):** https://7tomars.web.id/mercusuar-pulse/
(GitHub Pages, served from `docs/` on the `main` branch.)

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
| `GET /v3/fear-and-greed/latest` | Sentiment cross-check for the regime call (non-fatal if unavailable on the tier) |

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

> **Status:** the live capture is added once the event Startup-tier key is
> provisioned to the local environment. Until then, everything in this repo
> runs and is tested in demo mode, and the demo page shows the exact output
> shape from sample data. No live figures are claimed anywhere in this repo
> before that capture exists.

## API feedback (honest draft, from building against the docs)

What the API made possible:

- One key and one base URL cover global metrics, listings, quotes and
  sentiment — the whole brief is four calls, which makes a daily agent cheap
  to run and easy to audit.
- `listings/latest` returning an array while `quotes/latest` returns an
  object keyed by symbol is a small inconsistency, but both shapes are
  documented and easy to normalise.

Where it got in the way (draft — items marked *unverified* have not yet been
confirmed against a live key):

- **Fear & greed lives outside the `/v1` namespace** (`/v3/fear-and-greed/latest`).
  Discovering that the sentiment endpoint is versioned differently from the
  rest of the Pro API took a separate docs hunt; a cross-reference from the
  market-data docs would help. *Whether the event Startup tier serves this
  endpoint on the Pro API key is unverified — the client treats its failure
  as non-fatal and the brief still completes from the other three endpoints.*
- **Field naming in global metrics is verbose**
  (`total_market_cap_yesterday_percentage_change`); a shorter alias or a
  field index in the docs would speed up first integration. *Unverified
  against a live response at the time of writing.*
- The free Basic tier's monthly credit budget is workable for development,
  but the per-endpoint credit costs are only obvious after reading the
  pricing/credits docs carefully — surfacing the credit cost of each call in
  the response envelope would make agent budgeting much easier.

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
docs/index.html      Static demo page (GitHub Pages) rendered from a sample brief
evidence/            How live evidence is captured, and the capture itself
```

## License

MIT — see `LICENSE`.

Not financial advice. Educational tooling only.

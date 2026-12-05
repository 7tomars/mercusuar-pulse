# Evidence — how the real-API proof is captured

Judges: the brief's numbers can be checked against the captured API
responses, with no network and no key, using the replay mode.

## Capture (with the event key, local environment only — never committed)

```bash
CMC_API_KEY=... node src/cli.js snapshot > evidence/snapshot.live.json
CMC_API_KEY=... node src/cli.js brief --json > evidence/brief.live.json
```

`snapshot.live.json` contains the four raw endpoint responses plus an
`evidence` array: endpoint, `mode: "live"`, HTTP status, latency and
timestamp for every call. (`evidence/*.live.json` is git-ignored by default —
remove that ignore line for the capture you want to publish with the
submission, after checking it contains no key; the key is only ever sent as
a request header and never appears in responses.)

## Verify / replay (anyone, offline)

```bash
node src/cli.js brief --input evidence/snapshot.live.json
```

This reproduces the brief from the captured responses deterministically.

## Status

**Live capture DONE — 5 Dec 2026, 14:20 UTC (21:20 WIB)**, via the secure
API-access flow, on a Basic-tier key: all four endpoints returned HTTP 200
with `credit_count` 1 each. `snapshot.live.json` and `brief.live.json` in
this folder are that capture and the brief replayed from it. The capture was
audited before publishing: it contains no API key (the key is only a request
header; the only long hex strings present are `token_address` values inside
the listings payload). The demo (`--demo`) still runs on clearly-labelled
sample data in the real API response shape, and the GitHub Pages page shows
the live capture first and the sample brief below it, labelled as sample.

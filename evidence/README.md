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

Live capture pending: it is added as soon as the event Startup-tier key is
provisioned to the local environment through the secure API-access flow.
Nothing in this repository claims live figures before that capture exists;
the demo (`--demo`, and the GitHub Pages page) runs on clearly-labelled
sample data in the real API response shape.

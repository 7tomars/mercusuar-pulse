import test from "node:test";
import assert from "node:assert/strict";
import { writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { CmcClient, ENDPOINTS } from "../src/cmcClient.js";
import { buildBrief, screen } from "../src/analyze.js";
import { loadSnapshotFile } from "../src/loadSnapshot.js";
const run = promisify(execFile);

test("demo snapshot covers all four endpoints in evidence", async () => {
  const c = new CmcClient({ demo: true });
  const snap = await c.snapshot(["BTC", "SOL"]);
  const eps = snap.evidence.map(e => e.endpoint);
  for (const p of Object.values(ENDPOINTS)) assert.ok(eps.includes(p), `missing ${p}`);
  assert.equal(snap.evidence[0].mode, "demo");
});
test("brief has regime, watchlist BTC+SOL and deterministic movers", async () => {
  const c = new CmcClient({ demo: true });
  const brief = buildBrief(await c.snapshot(["BTC", "SOL"]));
  assert.equal(brief.regime.regime, "Risk-On");
  assert.deepEqual(brief.watchlist.map(w => w.symbol).sort(), ["BTC", "SOL"]);
  assert.ok(brief.topMovers[0].note.includes("PEPE")); // largest absolute 24h move in fixture
  assert.ok(brief.topMovers[0].note.includes("PARABOLIC"));
});
test("screener excludes parabolic PEPE", async () => {
  const c = new CmcClient({ demo: true });
  const snap = await c.snapshot();
  assert.ok(!screen(snap.listings).some(s => s.symbol === "PEPE"));
});
test("live mode sends API key header and records status", async () => {
  let seen;
  const fakeFetch = async (url, opts) => { seen = opts.headers; return { ok: true, status: 200, json: async () => ({ data: {} }) }; };
  const c = new CmcClient({ apiKey: "test-key-not-real", fetchFn: fakeFetch });
  await c.globalMetrics();
  assert.equal(seen["X-CMC_PRO_API_KEY"], "test-key-not-real");
  assert.equal(c.evidence[0].status, 200);
});
test("--input replays a captured snapshot deterministically", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "pulse-snap-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const c = new CmcClient({ demo: true });
  const snap = await c.snapshot(["BTC", "SOL"]);
  const file = join(dir, "snap.json");
  await writeFile(file, JSON.stringify(snap));
  const loaded = await loadSnapshotFile(file);
  const a = buildBrief(loaded, ["BTC", "SOL"]);
  const b = buildBrief(await loadSnapshotFile(file), ["BTC", "SOL"]);
  assert.equal(a.regime.regime, "Risk-On");
  assert.deepEqual(a.topMovers, b.topMovers);
  assert.deepEqual(a.watchlist, b.watchlist);
  assert.equal(loaded.evidence.length, 4); // evidence provenance survives the round-trip
});
test("--input rejects a file with the wrong shape", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pulse-bad-"));
  const file = join(dir, "bad.json");
  await writeFile(file, JSON.stringify({ hello: "world" }));
  await assert.rejects(() => loadSnapshotFile(file), /expected shape/);
  await rm(dir, { recursive: true, force: true });
});
test("CLI: snapshot capture then brief --input replay produces the same brief", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "pulse-cli-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "snap.json");
  const cap = await run("node", ["src/cli.js", "snapshot", "--demo"], { cwd: new URL("..", import.meta.url).pathname });
  await writeFile(file, cap.stdout);
  const replay = await run("node", ["src/cli.js", "brief", "--input", file], { cwd: new URL("..", import.meta.url).pathname });
  assert.match(replay.stdout, /Regime: Risk-On/);
  assert.match(replay.stdout, /PEPE/);
  const direct = await run("node", ["src/cli.js", "brief", "--demo"], { cwd: new URL("..", import.meta.url).pathname });
  // Same content lines except the generated-at timestamp / mode label header.
  const strip = s => s.split("\n").filter(l => !l.startsWith("MARKET BRIEF")).join("\n");
  assert.equal(strip(replay.stdout), strip(direct.stdout));
});

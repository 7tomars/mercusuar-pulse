#!/usr/bin/env node
// Mercusuar Pulse CLI. Usage:
//   node src/cli.js brief|movers|screener|watch [--demo] [--json] [--symbols BTC,SOL,ETH]
//   node src/cli.js brief --input <snapshot.json> [--json]   replay a captured snapshot, no network
//   node src/cli.js snapshot [--demo] > snapshot.json        capture a raw snapshot (for evidence / replay)
// Live mode (no --demo, no --input) reads CMC_API_KEY from the environment only.
import { CmcClient } from "./cmcClient.js";
import { loadSnapshotFile } from "./loadSnapshot.js";
import { buildBrief, briefToText, topMovers, screen, watchlistVerdicts, classifyRegime, explainMover } from "./analyze.js";

const args = process.argv.slice(2);
const cmd = args[0] || "brief";
const demo = args.includes("--demo");
const json = args.includes("--json");
const symArg = args.find(a => a.startsWith("--symbols="));
const symbols = symArg ? symArg.split("=")[1].split(",").map(s => s.trim().toUpperCase()) : ["BTC", "SOL"];
const inputEq = args.find(a => a.startsWith("--input="));
const inputIdx = args.indexOf("--input");
const inputPath = inputEq ? inputEq.split("=").slice(1).join("=") : (inputIdx >= 0 ? args[inputIdx + 1] : null);
if (inputIdx >= 0 && !inputPath) { console.error("--input needs a file path, e.g. --input evidence/snapshot.live.json"); process.exit(2); }

let snap;
try {
  if (inputPath) {
    snap = await loadSnapshotFile(inputPath);
  } else {
    const client = new CmcClient({ demo });
    snap = await client.snapshot(symbols);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

if (cmd === "snapshot") {
  console.log(JSON.stringify(snap, null, 2));
  process.exit(0);
}

const brief = buildBrief(snap, symbols);
let out;
if (cmd === "brief") out = json ? brief : briefToText(brief);
else if (cmd === "movers") { const m = topMovers(snap.listings).map(c => ({ symbol: c.symbol, note: explainMover(c) })); out = json ? m : m.map(x => x.note).join("\n"); }
else if (cmd === "screener") { const s = screen(snap.listings); out = json ? s : s.map(x => `${x.symbol}: ${x.note}`).join("\n") || "Tidak ada yang lolos saringan."; }
else if (cmd === "watch") { const w = watchlistVerdicts(snap.quotes, classifyRegime(snap.global, snap.fearGreed)); out = json ? w : w.map(x => `${x.symbol} $${x.price} (${x.change24h}%) → ${x.verdict}`).join("\n"); }
else { console.error(`Unknown command: ${cmd}`); process.exit(2); }
console.log(typeof out === "string" ? out : JSON.stringify(out, null, 2));

// Load a previously captured snapshot JSON file and replay it through the
// exact same analysis pipeline — no network, no API key, deterministic.
//
// A snapshot file is the object returned by CmcClient.snapshot():
//   { global, listings, quotes, fearGreed, evidence }
// Capture one with:  node src/cli.js snapshot [--demo] > snap.json
// Replay it with:    node src/cli.js brief --input snap.json
//
// As a convenience, a file containing a brief produced by
// `brief --json` from a *snapshot-shaped* capture is NOT accepted — briefs are
// lossy (they drop raw listings). Always capture with the `snapshot` command.
import { readFile } from "node:fs/promises";
import { ENDPOINTS } from "./cmcClient.js";

export async function loadSnapshotFile(path) {
  let raw;
  try {
    raw = await readFile(path, "utf8");
  } catch (e) {
    throw new Error(`Cannot read snapshot file ${path}: ${e.message}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    throw new Error(`Snapshot file ${path} is not valid JSON: ${e.message}`);
  }
  const snap = parsed?.snapshot ?? parsed;
  if (!snap?.global?.data || !Array.isArray(snap?.listings?.data) || !snap?.quotes?.data || typeof snap.quotes.data !== "object") {
    throw new Error(
      `Snapshot file ${path} does not have the expected shape ` +
      `({ global, listings, quotes, fearGreed }). Capture one with: node src/cli.js snapshot > snap.json`
    );
  }
  const evidence = Array.isArray(snap.evidence) && snap.evidence.length
    ? snap.evidence
    : Object.values(ENDPOINTS).map(p => ({ endpoint: p, mode: "input", status: "file", latencyMs: 0, at: new Date().toISOString() }));
  return {
    global: snap.global,
    listings: snap.listings,
    quotes: snap.quotes,
    fearGreed: snap.fearGreed ?? null,
    evidence,
  };
}

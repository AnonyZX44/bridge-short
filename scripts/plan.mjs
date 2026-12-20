#!/usr/bin/env node
// Resolve render config (workflow_dispatch inputs override
// render-request.json), validate it, and emit the chunk matrix.
// Env in:  INPUT_COMPOSITION, INPUT_ENTRY, INPUT_TOTAL_FRAMES, INPUT_PARTS,
//          INPUT_CONCURRENCY, INPUT_CRF, INPUT_SCALE, INPUT_PRESET,
//          INPUT_AUDIO_PATH, INPUT_ASSETS_URL, INPUT_OUTPUT_NAME
// Out (stdout, also appended to $GITHUB_OUTPUT when set):
//          matrix=<json> plus one key=value line per config field.
import { readFileSync, appendFileSync, existsSync } from "node:fs";

const file = existsSync("render-request.json")
  ? JSON.parse(readFileSync("render-request.json", "utf8"))
  : {};

const pick = (env, key, fallback) => {
  const v = process.env[env];
  return v !== undefined && v !== "" ? v : (file[key] ?? fallback);
};

const cfg = {
  composition: String(pick("INPUT_COMPOSITION", "composition", "RenderTest")),
  entry: String(pick("INPUT_ENTRY", "entry", "src/index.tsx")),
  total_frames: Number(pick("INPUT_TOTAL_FRAMES", "total_frames", 90)),
  parts: Number(pick("INPUT_PARTS", "parts", 10)),
  concurrency: Number(pick("INPUT_CONCURRENCY", "concurrency", 4)),
  crf: Number(pick("INPUT_CRF", "crf", 18)),
  scale: Number(pick("INPUT_SCALE", "scale", 1)),
  preset: String(pick("INPUT_PRESET", "preset", "veryfast")),
  audio_path: String(pick("INPUT_AUDIO_PATH", "audio_path", "")),
  assets_url: String(pick("INPUT_ASSETS_URL", "assets_url", "")),
  output_name: String(pick("INPUT_OUTPUT_NAME", "output_name", "render")),
};

const fail = (msg) => { console.error(`plan: ${msg}`); process.exit(1); };
if (!/^[A-Za-z0-9_-]+$/.test(cfg.composition)) fail("bad composition id");
if (!Number.isInteger(cfg.total_frames) || cfg.total_frames < 1) fail("total_frames must be >= 1");
if (!Number.isInteger(cfg.parts) || cfg.parts < 1 || cfg.parts > 20) fail("parts must be 1..20");
if (!Number.isInteger(cfg.concurrency) || cfg.concurrency < 1 || cfg.concurrency > 8) fail("concurrency must be 1..8");
if (!(cfg.crf >= 0 && cfg.crf <= 51)) fail("crf must be 0..51");
if (!(cfg.scale > 0 && cfg.scale <= 2)) fail("scale must be (0,2]");
if (!/^[A-Za-z0-9._-]+$/.test(cfg.output_name)) fail("bad output_name");
if (cfg.assets_url && !/^https:\/\//.test(cfg.assets_url)) fail("assets_url must be https");

const parts = Math.min(cfg.parts, cfg.total_frames);
const step = Math.ceil(cfg.total_frames / parts);
const include = [];
for (let i = 0; i < parts; i++) {
  const a = i * step;
  if (a >= cfg.total_frames) break;
  const b = Math.min(a + step - 1, cfg.total_frames - 1);
  include.push({ idx: i, pad: String(i).padStart(2, "0"), frames: `${a}-${b}`, count: b - a + 1 });
}
// Invariant: chunks cover every frame exactly once.
const covered = include.reduce((s, c) => s + c.count, 0);
if (covered !== cfg.total_frames) fail(`chunk coverage ${covered} != ${cfg.total_frames}`);

const lines = [
  `matrix=${JSON.stringify({ include })}`,
  `parts_actual=${include.length}`,
  ...Object.entries(cfg).map(([k, v]) => `${k}=${v}`),
];
console.log(lines.join("\n"));
console.error(`plan: ${cfg.composition} ${cfg.total_frames}f in ${include.length} chunks ` +
  `(${include.map((c) => c.frames).join(", ")}) concurrency=${cfg.concurrency}`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, lines.join("\n") + "\n");

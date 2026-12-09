// usage: OUT=<dir> node scripts/stills.mjs <frames> <scale>
// renders stills of the bridge composition into OUT (default /storage/emulated/0/Download/Opencode/Remotion/stills)
// GL: angle-egl works on Termux with SwiftShader; swangle/swiftshader fail with "BindToCurrentSequence".
import fs from "node:fs";
import path from "node:path";
if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const OUT = process.env.OUT || "/storage/emulated/0/Download/Opencode/Remotion/stills";
const [frames, scale = "0.5"] = process.argv.slice(2);
const prefix = process.env.SHOT_PREFIX || "bridge_";
const browserExecutable = process.env.CHROME || "/data/data/com.termux/files/usr/lib/chromium/chrome";
const chromiumOptions = { gl: process.env.GL || "angle-egl" };

fs.mkdirSync(OUT, { recursive: true });
const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.tsx"),
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({ serveUrl, id: process.env.COMP || "BridgeShort", browserExecutable, chromiumOptions, });
const onBrowserLog = (l) => {
  if (l.type === "error") console.log(`[error]`, String(l.text).slice(0, 200));
};
for (const f of frames.split(",").map(Number)) {
  const out = path.join(OUT, `${prefix}${f}.jpg`);
  const t0 = Date.now();
  await renderStill({
    composition, serveUrl, frame: f, output: out,
    imageFormat: "jpeg", jpegQuality: 90, scale: Number(scale),
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000, onBrowserLog,
  });
  console.log("still", f, path.basename(out), ((Date.now() - t0) / 1000).toFixed(1) + "s");
}

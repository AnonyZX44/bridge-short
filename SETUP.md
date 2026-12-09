# Shorts — Remotion rig

Working dir: `~/shorts`. Output: `/storage/emulated/0/Download/Opencode/Remotion/`.

## Stack (installed, verified)

```
remotion 4.0.549        @remotion/cli, bundler, renderer, three
three 0.181.2           @react-three/fiber 8.18.0
@react-three/postprocessing 2.19.1   postprocessing 6.38.0
react 18.3.1            react-dom 18.3.1
node 26.14.0            npm 12.2.3
chromium 158.0.8127.107 ($PREFIX/lib/chromium/chrome)
ffmpeg 9.1              ffprobe
python3 3.14.10         numpy 2.5.5, pillow 13.0.0, scipy 1.18.1
```

## Commands

```
OUT=/storage/emulated/0/Download/Opencode/Remotion/stills \
REMOTION_TMP=/storage/emulated/0/Download/Opencode/Remotion/tmp \
node scripts/stills.mjs 60,400 0.4
```

Render video later:
```
REMOTION_TMP=/storage/emulated/0/Download/Opencode/Remotion/tmp \
node node_modules/@remotion/cli/remotion-cli.js render src/index.tsx BridgeShort \
  /storage/emulated/0/Download/Opencode/Remotion/video/bridge.mp4 \
  --codec h264 --crf 16 --scale 1.3333 \
  --browser-executable /data/data/com.termux/files/usr/lib/chromium/chrome --gl angle-egl
```

## Hard-won facts

- Entry must be `.tsx`, not `.ts` — esbuild parses JSX in `index.ts` as TypeScript and dies on `<Composition`.
- `gl: angle-egl` is the only renderer that works here. `swangle` and `swiftshader` both fail with `BindToCurrentSequence failed` / `GL_VENDOR = Disabled`.
- Chromium auto-download fails (`Unsupported platform: android`) — always pass `browserExecutable`.
- One still at `--scale 0.4` takes ~3.5 min on this phone. A 67 s 2K render is not practical here; use stills for look checks and render the final on a PC.
- `public/bridge/kenney/*.glb` are missing → 52× 404 per bundle, the Kenney kit props silently drop. The bridge geometry, houses, characters and post chain are all procedural, so the still is still representative.
- `~/shots` was a typo dir; the real project is `~/shorts`.

## Assets copied

```
src/index.tsx                 Root, composition BridgeShort 1080x1920 30fps
src/videos/bridge/*           the skill's templates/bridge (14 files)
scripts/stills.mjs            still renderer (OUT/PREFIX/GL overridable)
scripts/bridge_merge.py       sandbox merge
scripts/bridge_shots.py       shot sheet
scripts/sbs_sheet.py          side-by-side against reference frames
scripts/short_qa.py           black/white/frozen/pop frame + loudness QA
```

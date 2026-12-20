# Render pipeline (bridge-short)

Parallel Remotion render rig on GitHub Actions (public repo = unlimited
Actions minutes). Replaces single-machine InstaBox renders.

## How it works

`render` workflow: **prepare** (validate config, build chunk matrix) →
**render** (matrix, up to 10 runners in parallel, each renders one chunk
muted, concurrency 4, cache for `node_modules` + Remotion Chrome) →
**join** (verify chunk count, ffmpeg concat, optional audio mux,
ffprobe verify, upload final artifact, 14-day retention).

## Render a production

1. Put the production's Remotion project in this repo (`src/`, entry
   `src/index.tsx` by default). Binary assets (GLB, audio, images) go in
   a zip hosted at an https URL — set `assets_url`; the workflow unzips
   it into `public/` before rendering (and in join, for audio).
2. Edit `render-request.json`:
   `composition`, `entry`, `total_frames`, `parts` (default 10),
   `concurrency` (default 4), `crf` (18), `scale` (1), `preset`,
   `audio_path` (e.g. `public/audio/mix.mp3`, muxed once in join),
   `assets_url`, `output_name`.
3. Push to `main`. The push triggers the render. Or run the workflow
   manually (workflow_dispatch) — inputs override the JSON.
4. Download the `<output_name>` artifact from the finished run.

Chunks render **muted** on purpose: audio muxed once at join avoids
chunk-boundary seams. A failed chunk retries once; join fails loudly if
any chunk is missing (never silently ships a truncated video).

## Sizing

Runner: 4 vCPU / 16 GB RAM. A 3777-frame video in 10 chunks =
~378 frames per runner. Wall time ≈ one chunk, not the whole video.
Heavy three.js scenes: keep concurrency 4; drop to 2 if a scene OOMs.

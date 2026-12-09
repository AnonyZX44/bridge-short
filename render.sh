#!/data/data/com.termux/files/usr/bin/bash
# Render penuh BridgeShort ke folder output. Jalankan di background.
set -u
OUTDIR=/storage/emulated/0/Download/Opencode/Remotion
cd /data/data/com.termux/files/home/shorts || exit 1

SCALE="${SCALE:-1.3333}"
CRF="${CRF:-16}"
CONC="${CONC:-2}"
FRAMES="${FRAMES:-}"
DEST="$OUTDIR/video/bridge_${SCALE}.mp4"

ARGS=(render src/index.tsx BridgeShort "$DEST"
  --codec h264 --crf "$CRF" --scale "$SCALE"
  --browser-executable /data/data/com.termux/files/usr/lib/chromium/chrome
  --gl angle-egl --concurrency "$CONC" --timeout 600000)

if [ -n "$FRAMES" ]; then
  ARGS+=(--frames "$FRAMES")
fi

T0=$(date +%s)
node node_modules/@remotion/cli/remotion-cli.js "${ARGS[@]}"
RC=$?
DT=$(( $(date +%s) - T0 ))
echo "rc=$RC dt=${DT}s dest=$DEST"
ls -lh "$DEST" 2>/dev/null

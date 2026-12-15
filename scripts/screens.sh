#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <page-path> <out-prefix>" >&2
  exit 1
fi

PAGE="${1#/}"
OUT="$2"
PORT="${PORT:-8790}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

if [ ! -x "$CHROME" ]; then
  echo "Chrome binary not found or not executable: $CHROME" >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
mkdir -p "$(dirname "$OUT")"

TMP_PROFILE="$(mktemp -d "${TMPDIR:-/tmp}/innova-screens-XXXXXX")"
SERVER_PID=""
FRAME_FILES=()

cleanup() {
  if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  for f in "${FRAME_FILES[@]+"${FRAME_FILES[@]}"}"; do
    rm -f "$f"
  done
  rm -f "$ROOT_DIR/_frame-"*.html
  rm -rf "$TMP_PROFILE"
}
trap cleanup EXIT INT TERM

python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$ROOT_DIR" >/dev/null 2>&1 &
SERVER_PID=$!

python3 - "$PORT" <<'PY'
import sys, time, urllib.request
port = int(sys.argv[1])
url = f"http://127.0.0.1:{port}/"
for _ in range(50):
    try:
        with urllib.request.urlopen(url, timeout=0.5):
            sys.exit(0)
    except Exception:
        time.sleep(0.1)
sys.exit("HTTP server failed to start")
PY

CHROME_COMMON=(
  "--headless=new"
  "--hide-scrollbars"
  "--virtual-time-budget=5000"
  "--user-data-dir=$TMP_PROFILE"
  "--no-first-run"
  "--no-default-browser-check"
  "--host-resolver-rules=MAP www.googletagmanager.com 0.0.0.0, MAP www.google-analytics.com 0.0.0.0, MAP static.cloudflareinsights.com 0.0.0.0, MAP cloudflareinsights.com 0.0.0.0"
)

for W in 320 390; do
  FRAME_NAME="_frame-${W}.html"
  FRAME_PATH="$ROOT_DIR/$FRAME_NAME"
  FRAME_FILES+=("$FRAME_PATH")
  cat >"$FRAME_PATH" <<HTML
<!DOCTYPE html>
<html lang="pl">
<head><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden;}</style></head>
<body><iframe src="/${PAGE}" style="display:block;width:${W}px;height:6000px;border:0"></iframe></body>
</html>
HTML
  "$CHROME" "${CHROME_COMMON[@]}" \
    --window-size=520,6000 \
    --screenshot="${OUT}-${W}.png" \
    "http://127.0.0.1:${PORT}/${FRAME_NAME}"
done

for W in 768 1440; do
  "$CHROME" "${CHROME_COMMON[@]}" \
    --window-size="${W},6000" \
    --screenshot="${OUT}-${W}.png" \
    "http://127.0.0.1:${PORT}/${PAGE}"
done

echo "Screenshots saved to ${OUT}-{320,390,768,1440}.png"

#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <page-path> <out-prefix>" >&2
  exit 1
fi

PAGE="${1#/}"
OUT="$2"
START_PORT="${PORT:-8790}"
HEIGHT="${HEIGHT:-14000}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

if [ ! -x "$CHROME" ]; then
  echo "Chrome binary not found or not executable: $CHROME" >&2
  exit 1
fi

if ! [[ "$START_PORT" =~ ^[1-9][0-9]*$ ]]; then
  echo "PORT must be a positive integer: $START_PORT" >&2
  exit 1
fi

if ! [[ "$HEIGHT" =~ ^[1-9][0-9]*$ ]]; then
  echo "HEIGHT must be a positive integer: $HEIGHT" >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
mkdir -p "$(dirname "$OUT")"

TMP_PROFILE="$(mktemp -d "${TMPDIR:-/tmp}/innova-screens-XXXXXX")"
PORT_FILE="$TMP_PROFILE/server.port"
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
  rm -rf "$TMP_PROFILE"
}
trap cleanup EXIT INT TERM

python3 - "$ROOT_DIR" "$START_PORT" "$PORT_FILE" >/dev/null 2>&1 <<'PY' &
import functools
import http.server
import os
import sys

root_dir = sys.argv[1]
start_port = int(sys.argv[2])
port_file = sys.argv[3]

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root_dir)


class BoundThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = False


server = None
for candidate in range(start_port, start_port + 50):
    try:
        server = BoundThreadingHTTPServer(("127.0.0.1", candidate), handler)
        break
    except OSError:
        continue

if server is None:
    server = BoundThreadingHTTPServer(("127.0.0.1", 0), handler)

chosen_port = server.server_address[1]
tmp_port_file = f"{port_file}.tmp"
with open(tmp_port_file, "w", encoding="utf-8") as fh:
    fh.write(f"{chosen_port}\n")
os.replace(tmp_port_file, port_file)

server.serve_forever()
PY
SERVER_PID=$!

for _ in $(seq 1 50); do
  if [ -s "$PORT_FILE" ]; then
    break
  fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "HTTP server process exited before binding a port" >&2
    exit 1
  fi
  sleep 0.1
done

if [ ! -s "$PORT_FILE" ]; then
  echo "HTTP server did not report a bound port in time" >&2
  exit 1
fi

PORT="$(cat "$PORT_FILE")"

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

if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "HTTP server process $SERVER_PID died after readiness probe" >&2
  exit 1
fi

CHROME_COMMON=(
  "--headless=new"
  "--hide-scrollbars"
  "--force-prefers-reduced-motion"
  "--virtual-time-budget=5000"
  "--user-data-dir=$TMP_PROFILE"
  "--no-first-run"
  "--no-default-browser-check"
  "--host-resolver-rules=MAP www.googletagmanager.com 0.0.0.0, MAP www.google-analytics.com 0.0.0.0, MAP static.cloudflareinsights.com 0.0.0.0, MAP cloudflareinsights.com 0.0.0.0"
)

run_chrome_screenshot() {
  local width="$1"
  local url="$2"
  local out_png="${OUT}-${width}.png"
  local win_width="$width"
  if [ "$width" -lt 520 ]; then
    win_width=520
  fi

  rm -f "$out_png"
  "$CHROME" "${CHROME_COMMON[@]}" \
    --window-size="${win_width},${HEIGHT}" \
    --screenshot="$out_png" \
    "$url"

  if [ ! -s "$out_png" ]; then
    echo "Screenshot missing or empty: $out_png" >&2
    exit 1
  fi
}

for W in 320 390; do
  FRAME_NAME="_frame-$$-${W}.html"
  FRAME_PATH="$ROOT_DIR/$FRAME_NAME"
  FRAME_FILES+=("$FRAME_PATH")
  cat >"$FRAME_PATH" <<HTML
<!DOCTYPE html>
<html lang="pl">
<head><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden;}</style></head>
<body><iframe src="/${PAGE}" style="display:block;width:${W}px;height:${HEIGHT}px;border:0"></iframe></body>
</html>
HTML
  run_chrome_screenshot "$W" "http://127.0.0.1:${PORT}/${FRAME_NAME}"
done

for W in 768 1440; do
  run_chrome_screenshot "$W" "http://127.0.0.1:${PORT}/${PAGE}"
done

echo "Screenshots saved to ${OUT}-{320,390,768,1440}.png"

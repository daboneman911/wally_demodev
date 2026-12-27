#!/usr/bin/env bash
# Runs the Wally Dashboard test suite against a local copy of index.html.
#
#   ./tests/run.sh              # everything
#   ./tests/run.sh roster obs   # only tests whose name matches
#
# Needs: python3, playwright + chromium (see README.md).
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(dirname "$DIR")"
PORT="${WALLY_TEST_PORT:-8899}"
export WALLY_TEST_PORT="$PORT"
export PATH="$PATH:$HOME/Library/Python/3.9/bin"

if [ ! -f "$ROOT/index.html" ]; then
    echo "index.html not found in $ROOT" >&2; exit 1
fi

# Everything started here is stopped however the run ends: finished, failed, Ctrl-C or
# killed. Stopping a test also closes its browser.
SERVER_PID=""; TEST_PID=""; OUT="$(mktemp)"
cleanup() {
    trap - EXIT INT TERM HUP
    for pid in $TEST_PID $SERVER_PID; do kill "$pid" 2>/dev/null; done
    for pid in $TEST_PID $SERVER_PID; do wait "$pid" 2>/dev/null; done
    rm -f "$OUT"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

# Reuse a server already on the port (and leave it running); otherwise start one.
# exec makes SERVER_PID the server itself: without it the kill only reached the subshell
# and the server stayed behind. Bound to this machine only.
if ! curl -sf "http://localhost:$PORT/index.html" -o /dev/null 2>/dev/null; then
    ( cd "$ROOT" && exec python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 ) &
    SERVER_PID=$!
    for _ in $(seq 1 30); do
        curl -sf "http://localhost:$PORT/index.html" -o /dev/null 2>/dev/null && break
        sleep 0.2
    done
fi

if [ $# -gt 0 ]; then
    FILES=""
    for pat in "$@"; do FILES="$FILES $(ls "$DIR"/test_*"$pat"*.py 2>/dev/null)"; done
    FILES=$(echo $FILES | tr ' ' '\n' | sort -u)
else
    FILES=$(ls "$DIR"/test_*.py)
fi
[ -z "$FILES" ] && { echo "no tests matched"; exit 1; }

pass=0; fail=0; failed=""
for f in $FILES; do
    name=$(basename "$f" .py)
    # In the background so a signal is handled at once, not after the test finishes.
    ( cd "$DIR" && exec python3 "$f" ) >"$OUT" 2>&1 &
    TEST_PID=$!
    wait "$TEST_PID"; TEST_PID=""
    out=$(cat "$OUT")
    if echo "$out" | grep -q "ALL PASS"; then
        pass=$((pass+1)); printf '  \033[32mPASS\033[0m  %s\n' "$name"
    else
        fail=$((fail+1)); failed="$failed $name"
        printf '  \033[31mFAIL\033[0m  %s\n' "$name"
        echo "$out" | sed 's/^/        /'
    fi
done

echo
echo "$pass passed, $fail failed"
[ -n "$failed" ] && echo "failed:$failed"
[ "$fail" -eq 0 ]

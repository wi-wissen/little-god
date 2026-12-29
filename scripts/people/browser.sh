#!/bin/bash
# Runs a command that opens a browser; at most two at a time on this machine, first come first served.
D=${TMPDIR:-/tmp}/little-god-queue; mkdir -p "$D/queue"
T="$D/queue/$(date +%s%N)-$$"; : > "$T"; trap 'rm -f "$T"' EXIT
while :; do
  first=1
  for q in $(ls "$D/queue" | sort); do
    [ "$D/queue/$q" = "$T" ] && break
    if kill -0 "${q##*-}" 2>/dev/null; then first=0; break; else rm -f "$D/queue/$q"; fi
  done
  if [ $first = 1 ]; then
    for n in 1 2; do exec 9>"$D/slot$n.lock"; if flock -n 9; then rm -f "$T"; "$@"; exit $?; fi; exec 9>&-; done
  fi
  sleep 1
done

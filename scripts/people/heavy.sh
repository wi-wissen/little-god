#!/bin/bash
# Queue for baking and painting (up to 1.4 GB each): at most two at a time on this machine. heavy.sh <command>
mkdir -p /tmp/little-god-heavy; TMPDIR=/tmp/little-god-heavy exec "$(dirname "$0")/browser.sh" "$@"

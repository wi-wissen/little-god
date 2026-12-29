#!/bin/bash
# The compact picture of a soldier for the author: show.sh <name> <height of the head in metres>
set -eo pipefail; cd "$(dirname "$0")/../.."; S="scripts/people/browser.sh node scripts/people/shot.mjs $1"; export NEAR=$2/0.35/0.62
($S body 1 | tail -1; $S dress 1 | tail -1) & ($S body 0 | tail -1; $S dress 0 | tail -1) & wait
python3 -I scripts/people/compare.py "$1"

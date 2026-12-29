#!/bin/bash
# One round for a person: bake, dye, then two pictures at once. round.sh <name> [goodness of the body picture]; NEAR as in shot.mjs
set -eo pipefail; cd "$(dirname "$0")/../.."
scripts/people/heavy.sh node scripts/people/bake.mjs "$1" | cut -c1-400; scripts/people/heavy.sh python3 -I scripts/people/dye.py "$1" | { grep nowhere || true; }
scripts/people/browser.sh node scripts/people/shot.mjs "$1" body ${2:-1} 2>&1 | tail -1 & scripts/people/browser.sh node scripts/people/shot.mjs "$1" dress 2>&1 | tail -1 & wait

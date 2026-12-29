#!/usr/bin/env bash
set -eu
dir=scripts/people/trio
if [ "$#" -eq 0 ]; then set -- boy priestess soldier-fjell-sword; fi
for name in "$@"; do
  node "$dir/source.mjs" "$name"
  node "$dir/bake.mjs" "$name"
  for stage in reduce unwrap; do
    blender -b -t 3 --factory-startup --python-exit-code 1 -P "$dir/$stage.py" -- "$name"
  done
  node "$dir/occlusion.mjs" "$name"
  node "$dir/pack.mjs" "$name"
done

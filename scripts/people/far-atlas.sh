#!/usr/bin/env bash
# From the repository root, after far.mjs. Only one process writes the shared files.
set -eu
node scripts/people/far-head.mjs
node scripts/people/far-shell.mjs
node scripts/people/far-cloth.mjs

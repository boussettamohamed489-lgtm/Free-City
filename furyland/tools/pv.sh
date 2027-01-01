#!/bin/bash
# pv.sh page out w h : builds and photographs a preview page
cd "$(dirname "$0")/.."; ../npm/node_modules/esbuild/bin/esbuild tools/prev/$1.js --bundle --format=esm --target=es2022 --outfile=tools/prev/$1.out.js --log-level=error && timeout 60 node tools/pv.cjs $1.html $2 $3 $4 "$5"

cd ../fury; npx esbuild tools/prev/$1.js --bundle --format=esm --outfile=tools/prev/$1.out.js --log-level=error && timeout 100 node tools/pv.cjs $1 $2 $3

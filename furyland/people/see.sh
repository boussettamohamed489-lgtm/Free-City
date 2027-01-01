# see.sh "ids" : builds in parallel, then a full and a close picture
cd ../hum; for i in $1; do (python3 -W ignore heroes.py $i 2>&1 | tail -3) & done; wait
bash ../fury/tools/hero.sh a.png "$1" ${2:-0.3} ${3:-0} ${4:-2.0} & bash ../fury/tools/hero.sh b.png "$1" ${2:-0.3} ${5:-.72} ${6:-.55} & wait

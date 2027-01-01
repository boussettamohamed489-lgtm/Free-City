cd ../hum; python3 -c "
from heroes import HER;print('\n'.join(HER))" | xargs -P 6 -I{} sh -c 'python3 -W ignore heroes.py {} 2>&1 | tail -1' | grep -v KB; cd ../fury; node tools/slim.mjs 2>&1| grep -v -c prune

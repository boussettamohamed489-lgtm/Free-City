cd "$(dirname "$0")"; python3 -c "
from heroes import HER;print('\n'.join(HER))" > ids; (cat ids | xargs -P 2 -I{} sh -c 'K=2 HOUT=out2/ python3 -W ignore heroes.py {}'; cat ids | xargs -P 2 -I{} sh -c 'python3 -W ignore heroes.py {}'; cd ../fury; node tools/slimhd.mjs; node tools/slim.mjs; echo ALL) 2>&1 | grep -v prune

cd "$(dirname "$0")"; rm -rf snap pf; mkdir snap; for f in low/*.npz low2/*.npz; do cp $f ${f%.npz}_?.png snap/; done; for f in out/*.npz; do k=$(basename $f .npz); [ -f out/${k}_n.png ] && cp $f out/${k}_?.png snap/; done
PYTHONPATH=../dl/py python3 pack.py snap pf ${1:-512} | tail -1; node lods.mjs pf ../fury/assets/gun | tail -1; cp pf/*.webp ../fury/assets/gun/; du -sh ../fury/assets/gun

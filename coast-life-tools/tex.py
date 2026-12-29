# colour atlas, and a second one with the normal in rgb and the roughness in alpha
import sys, json, glob, numpy as np
from PIL import Image
av, id, out, grade = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
d = glob.glob(f'/home/user/microsoft/microsoft-rocketbox/Assets/Avatars/*/{av}/Textures')[0]
def op(k):
    f = glob.glob(f'{d}/*_{k}.tga'); return Image.open(f[0]) if f else None
C = Image.new('RGBA', (4096, 3072)); N = Image.new('RGBA', (4096, 3072), (128, 128, 255, 140)); meta = {}
for x, p in ((0, 'body'), (2048, 'head')):
    c = op(p + '_color').convert('RGB').resize((2048, 2048)); n = op(p + '_normal').convert('RGB').resize((2048, 2048)); s = np.asarray(op(p + '_specular').convert('L').resize((2048, 2048)), np.float32) / 255
    a = np.asarray(c, np.float32) / 255
    if p == 'head': meta['face'] = [int(v * 255) for v in a[int(2048*.62):int(2048*.68), int(2048*.44):int(2048*.56)].mean((0, 1))]
    if 'tan' in grade:
        mx, mn = a.max(2), a.min(2); sat = (mx - mn) / np.maximum(mx, .01); w = np.clip((sat - .16) / .12, 0, 1) * np.clip((a[..., 0] - .42) / .15, 0, 1) * (a[..., 0] > a[..., 2] * 1.12)
        if p == 'head': yy, xx = np.mgrid[:2048, :2048]; w = w * (1 - ((yy > 1640) & (xx < 760)))
        a = a * (1 + (np.array(grade['tan'], np.float32) - 1) * w[..., None])
    a = np.clip(a * np.array(grade.get(p, [1, 1, 1]), np.float32), 0, 1); C.paste(Image.fromarray((a * 255).astype(np.uint8)), (x, 0))
    r = np.clip((.74 if p == 'head' else .92) - s * (.62 if p == 'head' else .8), .2, .95)
    if p == 'head':
        yy, xx = np.mgrid[:2048, :2048]; l = a.max(2); eye = (yy > 1640) & (xx > 370) & (xx < 760); r = np.where(eye, .14, np.where((l < .3) & (a.max(2) - a.min(2) < .13) & (yy < 1180), np.maximum(r, .82), r))
    else: r = np.maximum(r, .5)
    m = np.dstack([np.asarray(n), (r * 255).astype(np.uint8)]); N.paste(Image.fromarray(m, 'RGBA'), (x, 0))
    if p == 'body': Image.fromarray((a * 255).astype(np.uint8)).resize((512, 512)).convert('RGB').tobytes and open('/tmp/claude-0/s/549213059116/scratchpad/conv/' + id + '_b.rgb', 'wb').write(Image.fromarray((a * 255).astype(np.uint8)).resize((512, 512)).tobytes())
o = op('opacity_color')
N.paste((128, 128, 255, 185), (0, 2048, 4096, 3072))
if o: C.paste(o.convert('RGBA').resize((2048, 1024)), (0, 2048))
C.save(f'{out}/{id}_c.webp', quality=92, method=4, exact=True); N.save(f'{out}/{id}_n.webp', quality=90, method=4, exact=True); print(id, meta)

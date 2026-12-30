"""ينشر تحديثا مباشرا: python3 tools/live.py "وصف التحديث". بعده ارفع public إلى المستودع والتطبيق ينزله لحاله.
يزيد رقم التحديث فقط إذا تغير ملف. APP أقل نسخة تطبيق (versionCode) يشتغل عليها التحديث."""
import hashlib, json, os, sys
APP, P = 4, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
F = {}
for d, _, fs in os.walk(P):
    for f in fs:
        p = os.path.relpath(os.path.join(d, f), P).replace(os.sep, '/')
        if p == 'live.json' or p.startswith('hd/') or f.startswith('.'): continue
        b = open(os.path.join(P, p), 'rb').read(); F[p] = [hashlib.sha256(b).hexdigest(), len(b)]
J = os.path.join(P, 'live.json'); old = json.load(open(J)) if os.path.exists(J) else {'v': 0, 'files': {}, 'note': ''}
if F != old['files']:
    ch = [p for p in F if old['files'].get(p) != F[p]]; note = sys.argv[1] if len(sys.argv) > 1 else sys.exit('اكتب وصف التحديث')
    json.dump({'v': old['v'] + 1, 'app': APP, 'note': note, 'url': 'https://github.com/boussettamohamed489-lgtm/Free-City', 'files': dict(sorted(F.items()))}, open(J, 'w'), ensure_ascii=False, indent=0)
    print('v', old['v'] + 1, len(ch), 'files', sum(F[p][1] for p in ch), 'bytes')
else: print('no change, v', old['v'])

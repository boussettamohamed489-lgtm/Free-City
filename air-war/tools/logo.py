import json,base64,numpy as np,os
from PIL import Image,ImageDraw,ImageFilter
P='/home/user/Free-City/air-war/public/'
d=json.load(open(P+'jets/f35.json'));b=base64.b64decode(d['b']);S=2048;m=Image.new('L',(S,S),0);D=ImageDraw.Draw(m);k=S*.036
for g in d['groups']:
    if g['r'] not in('body','glass'):continue
    p=np.frombuffer(b,'i2',g['n']*3,g['o'][0]).reshape(-1,3)/1500;i=np.frombuffer(b,'u2',g['i'],g['o'][3]).reshape(-1,3)
    for t in i: D.polygon([(S/2+p[v][0]*k,S*.51+p[v][2]*k) for v in t],fill=255)
def mark(bg):
    y=np.linspace(0,1,S)[:,None];x=np.linspace(-1,1,S)[None]
    if bg:
        a=np.array([24,19,17])[None,None]*(1-y[...,None])+np.array([92,34,14])[None,None]*y[...,None];r=np.sqrt(x**2*1.1+((y-.78)*2)**2);a=a+np.exp(-(r*1.5)**2)[...,None]*np.array([190,92,26]);im=Image.fromarray(np.clip(np.broadcast_to(a,(S,S,3)),0,255).astype('u1')).convert('RGBA')
    else: im=Image.new('RGBA',(S,S),(0,0,0,0))
    o=Image.new('RGBA',(S,S),(0,0,0,0));q=ImageDraw.Draw(o);R=S*.42
    for i in range(700):
        t=i/699;a=np.radians(-50+t*280);s=np.sin(np.pi*t);w=S*(.005+.03*s**1.3);X,Y=S/2+R*np.cos(a),S*.5+R*np.sin(a);q.ellipse([X-w,Y-w,X+w,Y+w],fill=(255,int(90+110*s),int(30+60*s),255))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(40)));im.alpha_composite(o)
    sh=Image.new('RGBA',(S,S),(10,7,6,255));sh.putalpha(m.filter(ImageFilter.GaussianBlur(26)).point(lambda v:int(v*.75)));im.alpha_composite(sh)
    yy=np.linspace(0,1,S)[:,None,None];j=np.broadcast_to(np.array([255,248,236])*(1-yy)+np.array([243,205,160])*yy,(S,S,3)).copy();j[:,S//2:]*=.82;J=Image.fromarray(j.astype('u1')).convert('RGBA');J.putalpha(m);im.alpha_composite(J);return im
os.makedirs(P+'art',exist_ok=True);I=mark(1);I.resize((512,512),Image.LANCZOS).convert('RGB').save(P+'art/icon.png');I.resize((432,432),Image.LANCZOS).convert('RGB').save('/home/user/Free-City/air-war/android/res/drawable-xxxhdpi/icon.png')
mark(0).resize((640,640),Image.LANCZOS).save(P+'art/mark.png');Image.open('art.png').convert('RGB').save(P+'art/cover.jpg',quality=94)

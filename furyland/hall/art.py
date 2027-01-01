# the pictures the screens of the hall show
import numpy as np; from PIL import Image,ImageDraw,ImageFilter
def hexg(w,h,s,col,base,lw=2,glow=6):
    im=Image.new('RGB',(w,h),(0,0,0)); d=ImageDraw.Draw(im); import math
    for j in range(-1,int(h/(s*1.5))+2):
        for i in range(-1,int(w/(s*1.732))+2):
            cx,cy=(i+(j&1)/2)*s*1.732,j*s*1.5; d.line([(cx+s*math.sin(a*math.pi/3),cy+s*math.cos(a*math.pi/3)) for a in range(7)],fill=col,width=lw)
    g=np.asarray(im).astype(float)+np.asarray(im.filter(ImageFilter.GaussianBlur(glow))).astype(float)*1.4; y,x=np.mgrid[0:h,0:w]; r=np.hypot((x/w-.5)*1.5,(y/h-.5)*1.6); k=np.clip(1-r,0,1)[...,None]; return np.clip(g*(.35+k)+np.array(base)*(.35+1.5*k**1.5),0,255)
def wings(d,cx,cy,s,c):
    for q in(-1,1):
        for i in range(4): p=[(.12,.3-i*.1),(1.1-i*.16,-.55+i*.12),(1.5-i*.2,-1.25+i*.22),(.95-i*.12,-1.0+i*.2),(.2,-.25+i*.05)]; d.polygon([(cx+q*(x+.3)*s,cy+(y+i*.3)*s) for x,y in p],fill=c[i])
    f=[(-.35,-.9),(.5,-.9),(.4,-.62),(-.06,-.62),(-.1,-.25),(.3,-.25),(.2,.03),(-.14,.03),(-.24,.75),(-.55,.75)]; d.polygon([(cx+(x+.02)*s,cy+y*s) for x,y in f],fill=(255,244,214))
a=hexg(1664,660,46,(70,150,255),(20,70,210)); y,x=np.mgrid[0:660,0:1664]; w=np.exp(-((y-330-70*np.sin(x/260))/26)**2)+.6*np.exp(-((y-330+60*np.sin(x/310+1))/14)**2); a=np.clip(a+w[...,None]*np.array([70,150,230]),0,255); r=np.hypot((x-832)/1.5,y-330); a=np.clip(a+np.exp(-(r/150)**2)[...,None]*np.array([150,190,255]),0,255); Image.fromarray(a.astype('u1')).save('back.png')
a=hexg(1100,2200,62,(120,200,255),(20,90,235),3,9); Image.fromarray(a.astype('u1')).save('skyl.png')
for k,(b,c) in enumerate(((((18,60,190)),[(160,220,255),(90,180,255),(50,130,250),(30,80,220)]),((110,20,160),[(255,210,120),(255,160,60),(255,110,50),(230,50,70)]))):
    im=Image.fromarray(hexg(900,850,50,(60,110,220) if k==0 else (190,70,200),b).astype('u1')); l=Image.new('RGB',im.size); wings(ImageDraw.Draw(l),450,455,215,c); g=np.asarray(l.filter(ImageFilter.GaussianBlur(28))).astype(float); q=np.asarray(l).astype(float); m=(q.sum(2)>0)[...,None]; o=np.where(m,q,np.clip(np.asarray(im)+g*.9,0,255)); Image.fromarray(o.astype('u1')).save('emb%d.png'%k)

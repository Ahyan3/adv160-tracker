# Makes what the moving bike needs from bike.webp: wheel.webp (one clean wheel) and shape.png
# (red = depth of the surface, green = wheel pixels that turn, blue = depth on the far side).
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
B=Image.open('bike.webp').convert('RGBA');W,H=B.size;A=np.asarray(B).astype(float)
# ---- one clean wheel: the clear 60 degree sector at the right of the front wheel, six times
F=(724.2,448.2,112.0);N=320;yy,xx=np.mgrid[0:N,0:N];u=(xx+.5)/N*2-1;v=(yy+.5)/N*2-1;r=np.hypot(u,v);a=np.arctan2(v,u);s=np.pi/3;a2=(a+s/2)%s-s/2
P=A.copy();P[...,:3]*=P[...,3:]/255
def samp(x,y):
    x=np.clip(x,0,W-1.01);y=np.clip(y,0,H-1.01);i=x.astype(int);j=y.astype(int);f=(x-i)[...,None];g=(y-j)[...,None]
    return P[j,i]*(1-f)*(1-g)+P[j,i+1]*f*(1-g)+P[j+1,i]*(1-f)*g+P[j+1,i+1]*f*g
w=samp(F[0]+r*F[2]*np.cos(a2),F[1]+r*F[2]*np.sin(a2));m=w[...,3:].clip(1);w[...,:3]=w[...,:3]*255/m
# even light around the tire, so the turning wheel does not flicker
k=1-np.clip((r-.6)/.08,0,1);bins=((a2+s/2)/s*30).astype(int).clip(0,29);ring=(r>.72)&(r<.97);L=w[...,:3].mean(2);g=np.array([L[ring&(bins==b)].mean() for b in range(30)]);w[...,:3]*=(k+(1-k)*(g.mean()/g[bins]))[...,None]
# an even hub, and a round edge
hub=r<.13;w[hub]=[44,46,48,255];w[(r>.045)&(r<.06)]=[90,92,94,255];w[...,3]*=np.clip((1-r)*N/2,0,1)
Image.fromarray(w.clip(0,255).astype('uint8'),'RGBA').save('wheel.webp',quality=82,method=6)
# ---- which pixels belong to the turning wheels. Polygons are in a 4x crop, as offsets from (ox, 320).
S=4;big=Image.new('L',(W*2,H*2),0);d=ImageDraw.Draw(big)
def poly(ox,pts,c):d.polygon([((ox+x/S)*2,(320+y/S)*2) for x,y in pts],fill=c)
def disc(x,y,R,c):d.ellipse([(x-R)*2,(y-R)*2,(x+R)*2,(y+R)*2],fill=c)
disc(F[0],F[1],115,255);RW=(151.3,458.5,102.0);disc(RW[0],RW[1],105.5,255)
poly(600,[(-10,-10),(246,-10),(246,238),(-10,610)],0)
poly(600,[(235,-10),(740,-10),(735,112),(690,130),(600,138),(545,185),(526,235),(520,452),(470,455),(420,330),(330,300),(250,250)],0)
poly(600,[(235,180),(300,165),(350,250),(480,470),(545,520),(550,690),(490,704),(395,500),(250,238)],0);disc(600+510/S,320+548/S,11,0)
poly(600,[(243,372),(300,372),(322,400),(322,462),(258,462),(236,420)],0);poly(600,[(226,482),(332,482),(332,598),(285,602),(250,560),(226,512)],0)
poly(30,[(-60,-60),(1000,-60),(1000,700),(800,690),(690,665),(600,612),(560,600),(410,502),(330,470),(100,318),(60,225),(60,60)],0)
poly(30,[(262,440),(420,500),(600,608),(700,650),(690,700),(650,690),(600,655),(480,645),(415,650),(385,695),(300,700),(235,660),(232,535)],0)
poly(30,[(690,770),(960,690),(1000,690),(1000,740),(740,812),(695,812)],0)
wm=np.asarray(big.filter(ImageFilter.GaussianBlur(1)).resize((W,H),3)).astype(float)
# the shadow under the wheels is part of the picture: keep it out of the wheel mask
# ---- depth: rounded from the outline inwards, with a chosen half width for each area (pixels)
solid=((A[...,3]>120)&(wm<128)).astype('uint8');small=np.asarray(Image.fromarray(solid*255).resize((W//2,H//2),3))>127
D=np.zeros(small.shape);cur=small.copy()
for _ in range(40):
    D+=cur;c=np.pad(cur,1);cur=cur&c[:-2,1:-1]&c[2:,1:-1]&c[1:-1,:-2]&c[1:-1,2:]
D*=2;t=np.sqrt(1-(1-np.clip(D/46,0,1))**2)
hw=Image.new('L',(W//2,H//2),62);q=ImageDraw.Draw(hw)
def area(pts,c):q.polygon([(x/2,y/2) for x,y in pts],fill=c)
area([(0,160),(120,170),(120,300),(0,400)],34);area([(600,40),(840,40),(840,215),(700,215)],58);area([(655,320),(800,320),(800,400),(740,400),(755,500),(700,500)],34)
z=np.asarray(hw.filter(ImageFilter.GaussianBlur(9))).astype(float)*(.12+.88*t)
def lump(base,pts,h,soft):
    i=Image.new('L',(W//2,H//2),0);ImageDraw.Draw(i).polygon([(x/2,y/2) for x,y in pts],fill=255);k=np.asarray(i.filter(ImageFilter.GaussianBlur(soft))).astype(float)/255;return base*(1-k)+h*k
z=lump(z,[(480,0),(575,0),(572,150),(545,150),(530,145),(480,145)],112,7) # mirror and grip stick out
z=lump(z,[(660,335),(700,335),(752,495),(720,500)],38,3);z=lump(z,[(20,235),(100,240),(80,300),(0,390)],10,4)
far=z.copy();z=lump(z,[(40,340),(90,335),(250,440),(255,480),(215,495),(50,400)],96,5)
z=lump(z,[(85,430),(170,430),(200,500),(95,500)],34,3)*(1)
z[-14:]=0;far[-14:]=0
up=lambda x:np.asarray(Image.fromarray((x*2).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6)).resize((W,H),3)).astype(float)
Image.fromarray(np.dstack([up(z),wm,up(far)]).clip(0,255).astype('uint8')).save('shape.png',optimize=True)
b=Image.new('RGBA',(W,H),(120,140,150,255));st=A.copy();st[...,3]*=1-wm/255;b.alpha_composite(Image.fromarray(st.astype('uint8')))
c=Image.new('RGB',(1700,900),(120,140,150));c.paste(b.convert('RGB'),(0,0));c.paste(Image.open('shape.png').getchannel(0),(850,0));wi=Image.open('wheel.webp');c.paste(wi,(0,575),wi);c.save('mk3d-preview.png')

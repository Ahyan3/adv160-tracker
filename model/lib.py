# Small modelling kit. Picture units: x to the front, y down (as in the side picture), z to the rider's right.
import numpy as np, math
from scipy.spatial import Delaunay
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
PARTS=[]   # (name, V[n,3] picture units, F list, material, options)
def add(name,V,F,mat,**o):
    V=np.asarray(V,float);PARTS.append((name,V,[tuple(int(i) for i in f) for f in F],mat,o))
def mir(V,F):
    W=V.copy();W[:,2]*=-1;return W,[tuple(reversed(f)) for f in F]
def both(name,V,F,mat,**o):
    V=np.asarray(V,float);add(name+'.R',V,F,mat,**o);add(name+'.L',*mir(V,F),mat,**o)
# ---- outlines
def rs(P,step=3.,closed=True):
    P=np.asarray(P,float);out=[];n=len(P)
    for i in range(n if closed else n-1):
        a,b=P[i],P[(i+1)%n];k=max(1,int(round(np.linalg.norm(b[:2]-a[:2])/step)));out+=[a+(b-a)*j/k for j in range(k)]
    if not closed:out.append(P[-1])
    return np.array(out)
def fil(P,r=4.,k=3,only=None):
    # round the corners of a closed outline
    P=np.asarray(P,float);out=[];n=len(P)
    for i in range(n):
        p=P[i];a=P[i-1]-p;b=P[(i+1)%n]-p;la,lb=np.linalg.norm(a),np.linalg.norm(b);q=min(r,la*.45,lb*.45)
        if q<.3:out.append(p);continue
        s,e=p+a/la*q,p+b/lb*q
        for j in range(k+1):t=j/k;out.append((1-t)**2*s+2*t*(1-t)*p+t*t*e)
    return np.array(out)
def spl(P,k=8,closed=False):
    # smooth curve through points (Catmull-Rom)
    P=np.asarray(P,float);n=len(P);out=[];R=range(n if closed else n-1)
    g=lambda i:P[i%n] if closed else P[min(max(i,0),n-1)]
    for i in R:
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for j in range(k):t=j/k;out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed:out.append(P[-1])
    return np.array(out)
def inside(P,Q):
    x,y=Q[:,0],Q[:,1];r=np.zeros(len(Q),bool);n=len(P)
    for i in range(n):
        x1,y1=P[i-1];x2,y2=P[i];c=(y1>y)!=(y2>y);r^=c&(x<(x2-x1)*(y-y1)/np.where(y2==y1,1e-9,y2-y1)+x1)
    return r
def dist(P,Q):
    d=np.full(len(Q),1e9)
    for i in range(len(P)):
        a,b=P[i-1],P[i];ab=b-a;t=np.clip(((Q-a)@ab)/max(ab@ab,1e-9),0,1);d=np.minimum(d,np.linalg.norm(Q-(a+t[:,None]*ab),axis=1))
    return d
def area(P):x,y=P[:,0],P[:,1];return .5*np.sum(x*np.roll(y,-1)-y*np.roll(x,-1))
def fill(P,step=4.,holes=(),edge=None):
    # points and triangles that fill an outline; the outline points come first
    P=rs(P,step*.8)
    if area(P)<0:P=P[::-1]
    H=[rs(h,step*.8) for h in holes];lo,hi=P.min(0),P.max(0);g=[]
    for j,y in enumerate(np.arange(lo[1],hi[1]+step,step*.87)):
        for x in np.arange(lo[0]-(j%2)*step/2,hi[0]+step,step):g.append((x,y))
    g=np.array(g);k=inside(P,g)&(dist(P,g)>step*.55)
    for h in H:k&=~inside(h,g)&(dist(h,g)>step*.55)
    A=[P]+H
    if edge: # extra rows close to the edge so that the rounded edge is smooth
        for e in edge:
            q=np.roll(P,-1,0)-np.roll(P,1,0);nrm=np.stack([-q[:,1],q[:,0]],1)/np.linalg.norm(q,axis=1)[:,None].clip(1e-9);r=P+nrm*e
            ok=inside(P,r)&(dist(P,r)>e*.8);A.append(r[ok]);
        k&=dist(P,g)>max(edge)+step*.4
    A.append(g[k]);Q=np.vstack(A);T=Delaunay(Q,qhull_options='QJ Qbb Qc').simplices;c=Q[T].mean(1);ok=inside(P,c)
    for h in H:ok&=~inside(h,c)
    T=T[ok];a=Q[T];s=(a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,1,1]-a[:,0,1])*(a[:,2,0]-a[:,0,0]);T=T[np.abs(s)>1e-3];s=s[np.abs(s)>1e-3];T[s<0]=T[s<0][:,::-1]
    return Q,T,[len(P)]+[len(h) for h in H]
class Field:
    # half width of the body: flat facets between control points, with slightly softened creases
    def __init__(s,C,soft=2.2,w=880,h=600):
        C=np.array(C,float);yy,xx=np.mgrid[0:h,0:w];f=LinearNDInterpolator(C[:,:2],C[:,2]);n=NearestNDInterpolator(C[:,:2],C[:,2]);z=f(xx,yy);m=np.isnan(z);z[m]=n(xx[m],yy[m]);s.g=gaussian_filter(z,soft)
    def __call__(s,Q):return map_coordinates(s.g,[Q[:,1],Q[:,0]],order=1,mode='nearest')
def panel(name,P,W,mat,off=0,t=8,r=2.2,step=4.,holes=(),sides='both',base=None,**o):
    # one body panel: outline P, outer surface W+off with a rounded edge, wall going t inwards (or to base)
    P=np.asarray(P,float);E=(r*.35,r) if r else None
    Q,T,L=fill(P,step,holes,E);n=len(Q);d=dist(rs(P,step*.8),Q)
    for h in holes:d=np.minimum(d,dist(rs(h,step*.8),Q))
    z=(W(Q) if callable(W) else np.full(n,float(W)))+off
    if r:u=np.clip(1-d/r,0,1);z=z-r*(1-np.sqrt(1-u*u))
    V=np.column_stack([Q,z]);F=[tuple(f) for f in T];s=0;V=[V]
    m=n
    for l in L:
        b=np.column_stack([Q[s:s+l],np.full(l,float(base)) if base is not None else z[s:s+l]-t]);V.append(b)
        for i in range(l):
            j=(i+1)%l;a=(s+i,s+j,m+j,m+i);F.append(a[::-1])
        s+=l;m+=l
    V=np.vstack(V)
    if sides=='both':both(name,V,F,mat,**o)
    elif sides=='R':add(name,V,F,mat,**o)
    else:add(name,*mir(V,F),mat,**o)
def prism(name,P,z0,z1,mat,bev=1.2,sides='R',**o):
    P=np.asarray(P,float);P=P if area(P)>0 else P[::-1];n=len(P)
    V=np.vstack([np.column_stack([P,np.full(n,float(z0))]),np.column_stack([P,np.full(n,float(z1))])])
    F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    f=both if sides=='both' else add
    if sides=='L':V,F=mir(V,F)
    f(name,V,F,mat,bevel=bev,**o)
def grid(A,close_u=False,close_v=False,caps=False):
    # A[u,v,3] to vertices and quads
    U,Vn=A.shape[:2];F=[]
    for u in range(U if close_u else U-1):
        for v in range(Vn if close_v else Vn-1):
            a=u*Vn+v;b=((u+1)%U)*Vn+v;c=((u+1)%U)*Vn+(v+1)%Vn;d=u*Vn+(v+1)%Vn;F.append((a,b,c,d))
    if caps:F+= [tuple(range(Vn)),tuple((U-1)*Vn+v for v in range(Vn))[::-1]]
    return A.reshape(-1,3),F
def frames(P):
    T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None].clip(1e-9);N=[];n=np.cross(T[0],[0.13,0.31,1.]);n/=np.linalg.norm(n)
    for t in T:n=n-t*(n@t);n/=np.linalg.norm(n);N.append(n)
    N=np.array(N);return T,N,np.cross(T,N)
def tube(name,P,r,mat,n=12,sides='R',sm=6,flat=1.,**o):
    P=np.asarray(P,float);R=np.broadcast_to(np.asarray(r,float),len(P)).copy()
    if sm>1 and len(P)>2:Q=spl(np.column_stack([P,R]),sm);P,R=Q[:,:3],Q[:,3]
    T,N,B=frames(P);a=np.arange(n)*2*np.pi/n;A=P[:,None]+R[:,None,None]*(np.cos(a)[None,:,None]*N[:,None]+flat*np.sin(a)[None,:,None]*B[:,None])
    V,F=grid(A,False,True,True);(both if sides=='both' else add)(name,V,F,mat,**o)
def lathe(name,prof,mat,c,ax=(0,0,1),n=48,closed=False,sides='R',**o):
    # prof: (radius, along axis). Turned about an axis through c.
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);u=np.cross(ax,[0,1,0.0]);u=u if np.linalg.norm(u)>.1 else np.cross(ax,[1,0,0]);u/=np.linalg.norm(u);v=np.cross(ax,u)
    p=np.asarray(prof,float);a=np.arange(n)*2*np.pi/n
    A=np.array(c,float)+p[None,:,1,None]*ax+p[None,:,0,None]*(np.cos(a)[:,None,None]*u+np.sin(a)[:,None,None]*v)
    V,F=grid(A,True,closed);F=[f for f in F]
    (both if sides=='both' else add)(name,V,F,mat,**o)
def loft(name,S,mat,n=28,cap=True,e=.6,eb=None,sides='R',k=6,smooth=True,**o):
    # stations: x, top y, bottom y, half width, [z centre]. Rounded box sections across the bike.
    S=np.array([list(s)+[0]*(5-len(s)) for s in S],float);S=spl(S,k) if smooth else S;a=np.arange(n)*2*np.pi/n;c,s=np.cos(a),np.sin(a);P=lambda v,q:np.sign(v)*np.abs(v)**q;A=[]
    for x,yt,yb,h,zc in S:
        ex=np.where(s>0,e,eb or e);A.append(np.column_stack([np.full(n,x),(yt+yb)/2-(yb-yt)/2*P(s,ex),zc+h*P(c,ex)]))
    V,F=grid(np.array(A),False,True,cap);F=[f[::-1] for f in F]
    (both if sides=='both' else add)(name,V,F,mat,**o)
def helix(name,a,b,R,r,turns,mat,sides='both',n=7,per=16):
    a,b=np.array(a,float),np.array(b,float);T=(b-a)/np.linalg.norm(b-a);u=np.cross(T,[0,0,1.]);u/=np.linalg.norm(u);v=np.cross(T,u);k=int(turns*per);t=np.linspace(0,1,k+1);w=2*np.pi*turns*t
    tube(name,a+t[:,None]*(b-a)+R*(np.cos(w)[:,None]*u+np.sin(w)[:,None]*v),r,mat,n=n,sides=sides,sm=1)

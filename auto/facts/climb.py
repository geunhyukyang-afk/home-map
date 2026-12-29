"""How much the way from the station to a home rises and falls. The way is the one walk.py found, not a straight line."""
import array,math,sys,zipfile
from pathlib import Path

STEP=1800;BLOCK=180
EVERY=30         # metres between two looks at the height
NOISE=3          # metres; smaller waves are the error of the model, not a hill
SPAN=120         # metres over which the steepest part is measured

class Ground:
    def __init__(self,path=Path(__file__).with_name('ground.zip')):self.zip=zipfile.ZipFile(path);self.names=set(self.zip.namelist());self.got={}
    def block(self,i,j):
        k=f'{i}_{j}'
        if k not in self.got:
            v=None
            if k in self.names:
                v=array.array('h');v.frombytes(self.zip.read(k))
                if sys.byteorder=='big':v.byteswap()
                for r in range(0,len(v),BLOCK):
                    s=0
                    for c in range(r,r+BLOCK):s+=v[c];v[c]=s
            self.got[k]=v
        return self.got[k]
    def cell(self,y,x):
        b=self.block(y//BLOCK,x//BLOCK);v=b[y%BLOCK*BLOCK+x%BLOCK] if b else 0
        return (v-1)/2 if v else None
    def at(self,p):
        """Metres above the sea, between the four cells around a point. None where nothing was kept."""
        y,x=p[0]*STEP-.5,p[1]*STEP-.5;i,j=math.floor(y),math.floor(x);u,v=y-i,x-j;s=0
        for a,b,w in((i,j,(1-u)*(1-v)),(i,j+1,(1-u)*v),(i+1,j,u*(1-v)),(i+1,j+1,u*v)):
            h=self.cell(a,b)
            if h is None:return None
            s+=h*w
        return s

def points(way,metres,every=EVERY):
    """(metres from the start, point) along the way at even steps, both ends included."""
    out=[(0,way[0])];done=0;at=0
    for p,q in zip(way,way[1:]):
        d=metres(p,q)
        while d and at+every<=done+d:
            at+=every;t=(at-done)/d;out.append((at,(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)))
        done+=d
    if done-at>1:out.append((done,way[-1]))
    return out

def profile(way,ground,metres):
    """[rise from start to end, all the way up, all the way down, steepest per cent] in whole metres, or None."""
    L=[(d,ground.at(p)) for d,p in points(way,metres)]
    if len(L)<2 or any(h is None for _,h in L):return None
    # Turning points: a change of direction counts only once it is larger than the noise.
    up=down=0;low=high=last=L[0][1];turn=0
    for _,h in L[1:]:
        if turn>=0 and h>high:high=h
        if turn<=0 and h<low:low=h
        if turn==0:
            if h-low>=NOISE:turn=1;last=low;high=h
            elif high-h>=NOISE:turn=-1;last=high;low=h
        elif turn==1 and high-h>=NOISE:up+=high-last;last=high;turn=-1;low=h
        elif turn==-1 and h-low>=NOISE:down+=last-low;last=low;turn=1;high=h
    if turn==1:up+=high-last
    if turn==-1:down+=last-low
    steep=0
    for i,(d,h) in enumerate(L):
        for e,k in L[i+1:]:
            if e-d>=SPAN*.75:steep=max(steep,abs(k-h)/(e-d))
            if e-d>=SPAN:break
    return [round(L[-1][1]-L[0][1]),round(up),round(down),round(steep*100)]

"""What may be loud around a published home: wide roads, railways above ground and runways, from OpenStreetMap.
OpenStreetMap data is © OpenStreetMap contributors (ODbL): it may be stored and published with that credit.
Distances only, no decibels: a distance says little about the sound itself (walls, slopes and floors change it).
usage: noise.py extract.osm.pbf [app folder]"""
import json,math,re,sys
from collections import defaultdict
from pathlib import Path
if __package__:from .walk import EVERY,metres,regions
else:from walk import EVERY,metres,regions

CELL=.005
LANE=3.3                 # metres, to get from the middle of a road to its edge
FAR=400                  # metres; anything further is written as 0
LANES={'motorway':4,'trunk':4,'primary':4,'secondary':2,'tertiary':2}
RUNWAY,REACH,SIDE=1500,8000,900   # a runway of airliners or jets, and the strip along its line where planes are low

def whole(t):
    """All lanes of the road, both ways, as far as the map tells."""
    m=re.match(r'\d+',t.get('lanes') or '');h=t['highway'].replace('_link','')
    one=t.get('oneway') in('yes','1','-1') or h=='motorway'
    n=int(m[0]) if m and 0<int(m[0])<=16 else (LANES.get(h,2)//2 if one else LANES.get(h,2))
    return n*2 if one and not t['highway'].endswith('_link') else n

def hidden(t):
    return t.get('tunnel') not in(None,'no') or t.get('covered')=='yes' or (t.get('layer') or '').startswith('-') or t.get('location')=='underground'

def kind(t):
    """('fast'|'road'|'rail', lanes) of a way that can be heard, or None."""
    if hidden(t):return None
    h=t.get('highway','')
    if h=='motorway' or h in LANES and t.get('motorroad')=='yes':return 'fast',whole(t)
    if h in LANES:
        n=whole(t);return ('road',n) if n>=4 else None
    if t.get('railway') in('rail','subway','light_rail','monorail') and t.get('service') not in('yard','siding','spur','crossover'):return 'rail',0

def off(p,a,b):
    """Metres from a point to a line."""
    k=math.cos(p[0]*math.pi/180);ay,ax,by,bx=(a[0]-p[0])*111195,(a[1]-p[1])*111195*k,(b[0]-p[0])*111195,(b[1]-p[1])*111195*k
    dy,dx=by-ay,bx-ax;l=dy*dy+dx*dx;t=0 if not l else max(0,min(1,-(ay*dy+ax*dx)/l))
    return math.hypot(ay+dy*t,ax+dx*t)

class Lines:
    def __init__(self):self.at=defaultdict(list)
    def add(self,a,b,v):
        n=max(1,int(metres(a,b)/200)+1)
        for c in {(math.floor((a[0]+(b[0]-a[0])*i/n)/CELL),math.floor((a[1]+(b[1]-a[1])*i/n)/CELL)) for i in range(n+1)}:self.at[c].append((a,b,v))
    def near(self,p):
        a,b=math.floor(p[0]/CELL),math.floor(p[1]/CELL)
        for i in(a-1,a,a+1):
            for j in(b-1,b,b+1):yield from self.at.get((i,j),())

def read(pbf,near):
    import osmium
    L=Lines();air=[]
    for o in osmium.FileProcessor(pbf,osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('highway','railway','aeroway')):
        if o.is_node():continue
        t=dict(o.tags);P=[(n.lat,n.lon) for n in o.nodes if n.location.valid()]
        if len(P)<2:continue
        if t.get('aeroway')=='runway' and metres(P[0],P[-1])>=RUNWAY and t.get('disused')!='yes' and t.get('abandoned')!='yes':air.append((P[0],P[-1],t.get('name') or t.get('ref') or ''))
        k=kind(t)
        if k:
            for a,b in zip(P,P[1:]):
                if near(a) or near(b):L.add(a,b,k)
    return L,air

def under(p,runs):
    """Kilometres from the end of a runway whose line the home stands on, 0 when there is none."""
    best=0
    for a,b,*_ in runs:
        for s,e in((a,b),(b,a)):   # out past e
            k=math.cos(e[0]*math.pi/180);uy,ux=(e[0]-s[0]),(e[1]-s[1])*k;n=math.hypot(uy,ux);uy/=n;ux/=n
            y,x=(p[0]-e[0])*111195,(p[1]-e[1])*111195*k;along=y*uy+x*ux
            if 0<along<=REACH and abs(y*ux-x*uy)<=SIDE:
                d=max(1,round(along/1000));best=min(best or d,d)
    return best

def around(p,L,air):
    """[fast road, wide road, its lanes, railway, runway km]: metres from the edge of the road or the line, 0 for none near."""
    fast=rail=9e9;road=None
    for a,b,(k,n) in L.near(p):
        d=off(p,a,b)
        if k=='rail':rail=min(rail,d);continue
        d=max(1,d-n*LANE/(4 if n>=4 else 2))   # the two directions are usually drawn apart
        if k=='fast':fast=min(fast,d)
        if d<=FAR and (road is None or d-10*n<road[0]-10*road[1]):road=d,n
    f=lambda d:max(1,round(d)) if d<=FAR else 0
    return [f(fast),f(road[0]) if road else 0,road[1] if road else 0,f(rail),under(p,air)]

def main(pbf,app=Path('app')):
    parts=regions(app,EVERY);cells={(math.floor(p[0]/.02),math.floor(p[1]/.02)) for v in parts.values() for p in v}
    wide={(a+i,b+j) for a,b in cells for i in(-1,0,1) for j in(-1,0,1)}
    L,air=read(pbf,lambda p:(math.floor(p[0]/.02),math.floor(p[1]/.02)) in wide)
    out={n:{f'{p[0]},{p[1]}':around(p,L,air) for p in sorted(at)} for n,at in parts.items()}
    V=[v for t in out.values() for v in t.values()];n=len(V)
    info={'homes':n,'runways':len(air),'fast150':sum(0<v[0]<=150 for v in V),'fast300':sum(0<v[0]<=300 for v in V),'road':sum(0<v[1]<=10*v[2] for v in V),'road2':sum(0<v[1]<=20*v[2] for v in V),
        **{f'rail{d}':sum(0<v[3]<=d for v in V) for d in(50,100,150,200)},'air':sum(v[4]>0 for v in V)}
    return out,info

if __name__=='__main__':
    app=Path(sys.argv[2] if len(sys.argv)>2 else 'app');out,info=main(sys.argv[1],app);print(json.dumps(info,ensure_ascii=False))
    if not info['fast300'] or not info['rail200'] or not info['runways']:sys.exit('roads, railways or runways are missing, kept the last files')
    (app/'facts/noise').mkdir(exist_ok=True)
    for n,v in out.items():(app/f'facts/noise/{n}.json').write_text(json.dumps(v,separators=(',',':')))

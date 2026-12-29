"""Which way the buildings of an apartment complex look, told from their outlines in OpenStreetMap.
OpenStreetMap data is © OpenStreetMap contributors (ODbL): it may be stored and published with that credit.
Only long, plain slabs are told: their living rooms are on the long side, and in Korea on the southern one of the two.
Towers, bent buildings and anything else stay unknown. A slab that looks east and west is told as that and no further.
Checked by hand on 2026-12-29 against the direction that agents wrote for 35 slabs of 20 complexes: all agreed.
usage: face.py extract.osm.pbf [app folder]"""
import json,math,re,sys
from collections import defaultdict
from pathlib import Path
if __package__:from .walk import regions
else:from walk import regions

CELL=.005
LONG,DEEP=18,6           # metres; anything shorter is a shop, a gate or a part of a building
SLAB,FULL=2,.8           # how many times longer than deep, and how much of its box the outline fills
WIDE=1.2                 # square kilometres; a larger area is a town, not a complex

def box(P):
    """(long side, short side, how full, bearing of the long side) of the smallest box round an outline of (lat, lon)."""
    k=math.cos(P[0][0]*math.pi/180);Q=[((x-P[0][1])*111195*k,(y-P[0][0])*111195) for y,x in P]
    area=abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(Q,Q[1:]+Q[:1])))/2;best=None
    for a,b in zip(Q,Q[1:]+Q[:1]):
        l=math.hypot(b[0]-a[0],b[1]-a[1])
        if l<1:continue
        u=(b[0]-a[0])/l,(b[1]-a[1])/l;s=[q[0]*u[0]+q[1]*u[1] for q in Q];t=[q[1]*u[0]-q[0]*u[1] for q in Q]
        w,h=max(s)-min(s),max(t)-min(t)
        if best is None or w*h<best[0]:best=w*h,w,h,u
    if not best or not best[0]:return None
    _,w,h,u=best
    if h>w:w,h,u=h,w,(-u[1],u[0])
    return w,h,area/(w*h),math.degrees(math.atan2(u[0],u[1]))%180

def look(b):
    """0 south, 1 southeast, 2 southwest, 3 east or west, None unknown."""
    w,h,full,along=b
    if w<SLAB*h or full<FULL:return None
    n=(along+90)%360
    if not 90<=n<270:n=(n+180)%360
    return 3 if n<112.5 or n>=247.5 else 1 if n<157.5 else 0 if n<202.5 else 2

def homes_in(t):
    """Whether the tags are those of an apartment building of four floors or more."""
    if t.get('building')!='apartments' and not (t.get('building') and re.search(r'\d동$',t.get('name',''))):return False
    m=re.match(r'\d+',t.get('building:levels',''));return not m or int(m[0])>=4

def inside(p,P):
    r=False
    for a,b in zip(P,P[1:]+P[:1]):
        if (a[0]>p[0])!=(b[0]>p[0]) and p[1]<(b[1]-a[1])*(p[0]-a[0])/(b[0]-a[0])+a[1]:r=not r
    return r

def size(P):
    k=math.cos(P[0][0]*math.pi/180)
    return abs(sum(a[1]*b[0]-b[1]*a[0] for a,b in zip(P,P[1:]+P[:1])))/2*k*111.195**2

def cells(P):
    a,o=[p[0] for p in P],[p[1] for p in P]
    for x in range(math.floor(min(a)/CELL),math.floor(max(a)/CELL)+1):
        for y in range(math.floor(min(o)/CELL),math.floor(max(o)/CELL)+1):yield x,y

def read(pbf):
    """[(tags, outline)] of the buildings and of the named residential areas."""
    import osmium
    out=[]
    for o in osmium.FileProcessor(pbf).with_areas(osmium.filter.KeyFilter('building','landuse')).with_filter(osmium.filter.KeyFilter('building','landuse')):
        if not o.is_area():continue
        t=dict(o.tags)
        if homes_in(t) or not t.get('building') and t.get('landuse')=='residential' and t.get('name'):
            for r in o.outer_rings():out.append((t,[(n.lat,n.lon) for n in r][:-1]))
    return out

def faces(shapes,homes):
    """{home: [buildings, south, southeast, southwest, east or west]}: the last four are the numbers of the buildings, ? for one without."""
    built=defaultdict(list);areas=[]
    for t,P in shapes:
        if len(P)<3:continue
        if t.get('building'):
            b=box(P)
            if b and b[0]>=LONG and b[1]>=DEEP:
                c=sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P);m=re.search(r'(\d+)\s*동?$',t.get('name:ko') or t.get('name') or '')
                built[math.floor(c[0]/CELL),math.floor(c[1]/CELL)].append((c,look(b),m[1] if m else '?'))
        else:
            s=size(P)
            if s<=WIDE:areas.append((s,P))
    at=defaultdict(list)
    for i,(s,P) in enumerate(areas):
        for c in cells(P):at[c].append(i)
    out={};told={}
    for p in homes:
        I=[i for i in at.get((math.floor(p[0]/CELL),math.floor(p[1]/CELL)),()) if inside(p,areas[i][1])]
        if not I:continue
        i=min(I,key=lambda i:areas[i][0])
        if i not in told:
            P=areas[i][1];L=[b for c in cells(P) for b in built.get(c,()) if inside(b[0],P)];seen=set();D=[[],[],[],[]];n=0
            for _,d,name in sorted(L,key=lambda b:(b[2]=='?',len(b[2]),b[2],b[0])):
                if name!='?' and name in seen:continue
                seen.add(name);n+=1
                if d is not None:D[d].append(name)
            told[i]=[n]+[' '.join(x) for x in D] if n else None
        if told[i]:out[p]=told[i]
    return out

def households(app):
    """{home: households}, where the app knows them."""
    return {tuple(e['ll']):e['hh'] for f in (app/'nat').glob('[0-9]*.json') for e in json.loads(f.read_text()) if e.get('ll') and e.get('hh')}

def main(pbf,app=Path('app')):
    parts=regions(app,'');got=faces(read(pbf),set().union(*parts.values()));hh=households(app)
    # A home of a few households inside an area of many buildings is a neighbour of that complex, not a part of it.
    got={p:v for p,v in got.items() if p not in hh or v[0]<=hh[p]/12+2}
    out={n:{f'{p[0]},{p[1]}':got[p] for p in sorted(at) if p in got} for n,at in parts.items()}
    return out,{'homes':sum(map(len,parts.values())),'found':len(got),'told':sum(any(v[1:]) for v in got.values())}

if __name__=='__main__':
    app=Path(sys.argv[2] if len(sys.argv)>2 else 'app');out,info=main(sys.argv[1],app);print(json.dumps(info))
    (app/'facts/face').mkdir(exist_ok=True)
    old=sum(len(json.loads(f.read_text())) for f in (app/'facts/face').glob('*.json'))
    if info['told']<5000 or info['found']<old*.9:sys.exit('too few complexes, kept the last files')
    for n,v in out.items():(app/f'facts/face/{n}.json').write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))

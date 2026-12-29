"""Hiking trails of the whole country, cut into small tiles for the map, from OpenStreetMap.
OpenStreetMap data is © OpenStreetMap contributors (ODbL): it may be stored and published with that credit.
usage: trail.py extract.osm.pbf [app folder]
app/facts/trail/{i}_{j}.json is [[level, name, [y, x, dy, dx, ...]], ...]: 1e-5 degrees from the tile corner, then steps.
The level is 1 easy, 2 moderate, 3 hard, and 0 where the map does not say. It is never guessed."""
import json,math,re,sys
from collections import defaultdict
from datetime import datetime,timedelta,timezone
from pathlib import Path

T=10000   # 0.1 degree in 1e-5 degrees
TOL=6     # metres a line may move when points are dropped
LEVEL={'hiking':1,'mountain_hiking':2,'demanding_mountain_hiking':3,'alpine_hiking':3,'demanding_alpine_hiking':3,'difficult_alpine_hiking':3}

def level(t):
    return LEVEL.get(t.get('sac_scale',''),0)

def trail(t,routed=False):
    """A path people walk for its own sake: unpaved paths, and other ways only on a hiking route or graded for hiking."""
    h=t.get('highway')
    if h not in('path','footway','steps','track'):return False
    if t.get('foot') in('no','private') or t.get('access') in('no','private') and t.get('foot') not in('yes','designated','permissive'):return False
    if t.get('area')=='yes' or t.get('golf') or t.get('indoor') in('yes','corridor') or t.get('footway') in('sidewalk','crossing','traffic_island'):return False
    if t.get('sac_scale') in LEVEL or routed:return True
    if h!='path' or t.get('bicycle')=='designated' or t.get('cycleway'):return False
    return t.get('surface') not in('asphalt','concrete','paving_stones','paved')

def plain(n):
    return re.sub(r'\s+',' ',n or '').strip()[:30]

def thin(P,tol=TOL):
    """Drop the points that lie within tol metres of the line (Douglas-Peucker). P is [(y, x)] in 1e-5 degrees."""
    if len(P)<3:return P
    ky=1.11;kx=ky*math.cos(math.radians(P[0][0]/1e5));keep={0,len(P)-1};todo=[(0,len(P)-1)]
    while todo:
        a,b=todo.pop();ay,ax=P[a];dy,dx=(P[b][0]-ay)*ky,(P[b][1]-ax)*kx;L=dy*dy+dx*dx;far,at=0,None
        for i in range(a+1,b):
            py,px=(P[i][0]-ay)*ky,(P[i][1]-ax)*kx;u=0 if not L else max(0,min(1,(py*dy+px*dx)/L))
            d=math.hypot(py-u*dy,px-u*dx)
            if d>far:far,at=d,i
        if at is not None and far>tol:keep.add(at);todo+=[(a,at),(at,b)]
    return [P[i] for i in sorted(keep)]

def cut(P):
    """Give each step of a line to the tile that holds its middle; neighbouring pieces share a point, so no gap shows."""
    out=[];now=None;L=[]
    for p,q in zip(P,P[1:]):
        k=(math.floor((p[0]+q[0])/2/T),math.floor((p[1]+q[1])/2/T))
        if k!=now:
            if L:out.append((now,L))
            now,L=k,[p]
        L.append(q)
    if L:out.append((now,L))
    return out

def pack(k,P):
    y,x=P[0];o=[y-k[0]*T,x-k[1]*T]
    for (a,b),(c,d) in zip(P,P[1:]):o+=[c-a,d-b]
    return o

def tiles(ways):
    """ways: (level, name, [(lat, lng)]) -> {tile: rows}"""
    out=defaultdict(list)
    for lv,name,ll in ways:
        P=[]
        for a,b in ll:
            p=(round(a*1e5),round(b*1e5))
            if not P or P[-1]!=p:P.append(p)
        if len(P)<2:continue
        for k,L in cut(thin(P)):out[k].append([lv,name,pack(k,L)])
    for v in out.values():v.sort(key=lambda r:(r[0],r[1],r[2]))
    return out

def read(path):
    import osmium
    from osmium import osm
    routes={}
    for r in osmium.FileProcessor(path,osm.RELATION):
        t=dict(r.tags)
        if t.get('type')=='route' and t.get('route') in('hiking','foot'):
            n=plain(t.get('name:ko') or t.get('name'))
            for m in r.members:
                if m.type=='w' and (m.ref not in routes or not routes[m.ref]):routes[m.ref]=n
    for w in osmium.FileProcessor(path,osm.NODE|osm.WAY).with_locations():
        if not w.is_way() or 'highway' not in w.tags:continue
        t=dict(w.tags)
        if not trail(t,w.id in routes):continue
        ll=[(n.location.lat,n.location.lon) for n in w.nodes if n.location.valid()]
        if len(ll)>1:yield level(t),plain(t.get('name:ko') or t.get('name') or routes.get(w.id)),ll

def main(path,app='app'):
    out=Path(app)/'facts'/'trail';got=tiles(read(path))
    # A broken download must not wipe what is published.
    if len(got)<200:raise SystemExit('too few trail tiles: '+str(len(got)))
    out.mkdir(parents=True,exist_ok=True);names={'index.json'}
    for (i,j),L in got.items():
        n=f'{i}_{j}.json';names.add(n);(out/n).write_text(json.dumps(L,ensure_ascii=False,separators=(',',':')))
    for f in out.glob('*.json'):
        if f.name not in names:f.unlink()
    at=datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d')
    (out/'index.json').write_text(json.dumps({'at':at,'n':sum(map(len,got.values())),'src':'© OpenStreetMap contributors, ODbL'},ensure_ascii=False))
    print(len(got),'tiles',sum(map(len,got.values())),'lines',sum(f.stat().st_size for f in out.glob('*.json'))//1024,'KB')

if __name__=='__main__':main(*sys.argv[1:])

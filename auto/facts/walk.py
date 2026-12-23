"""Walking minutes from every published home to the stations and schools around it, along the foot network of OpenStreetMap.
OpenStreetMap data is © OpenStreetMap contributors (ODbL): it may be stored and published with that credit.
usage: walk.py extract.osm.pbf [app folder]"""
import heapq,json,math,re,sys
from collections import defaultdict
from pathlib import Path

PACE=67          # metres a minute, 4 km/h; waiting at crossings is not counted
LIMIT=30*PACE    # nothing further than half an hour is published
SCHOOL=20*PACE   # the same limit for schools
DOOR=500         # an entrance belongs to the nearest station, and only within this distance
GAP=250          # a home further than this from any path is left out
CELL=.002        # degrees, about 200 m
NOWALK={'motorway','motorway_link','construction','proposed','raceway','bus_guideway','abandoned','razed','platform_edge','corridor_closed'}

def metres(p,q):
    r=math.pi/180;x=(q[1]-p[1])*r*math.cos((p[0]+q[0])*r/2);y=(q[0]-p[0])*r
    return 6371000*math.hypot(x,y)

def walkable(t):
    h=t.get('highway')
    if not h or h in NOWALK:return False
    foot=t.get('foot')
    if foot in('no','use_sidepath'):return False
    if foot:return True
    return t.get('access')!='no' and t.get('motorroad')!='yes'

# City lines the map draws as ordinary railways, each inside its own area.
RAIL=[('서해선',{'원종','소새울','시흥대야','신천','신현','시흥시청','시흥능곡','달미','선부','초지','시우','원시'},(37.2,126.7,37.7,126.9)),
      ('대경선',{'구미','사곡','북삼','왜관','서대구','대구','동대구','경산'},(35.7,128.3,36.2,128.85))]
# The company names the line where the map does not.
OWNER={'골드라인':'김포골드라인','로템SRS':'신림선','지티엑스에이':'GTX-A'}
# Depots, airport shuttles and sightseeing rails along the east coast are not stations to live by.
SKIP=re.compile(r'기지|임시승강장|탑승동|^제[12]터미널$|^(?:봉수항|죽변|하트해변|후정)$')

def rail(n,p):
    return next((line for line,names,(a,b,c,d) in RAIL if p and n in names and a<=p[0]<=c and b<=p[1]<=d),'')

def line(t,p=None):
    return rail(plain(t.get('name:ko') or t.get('name')),p) or next((v for k,v in OWNER.items() if k in t.get('operator','')),'')

def urban(t,p=None):
    """A station node of a city line, for the lines the official files lack."""
    if t.get('railway') not in('station','halt') or t.get('disused')=='yes' or t.get('abandoned')=='yes':return False
    if SKIP.search(plain(t.get('name:ko') or t.get('name'))):return False
    if t.get('station') in('subway','light_rail') or 'yes' in(t.get('subway'),t.get('light_rail')):return True
    if re.search('전철|도시철도|지하철|서해철도|지티엑스',t.get('network','')+t.get('line','')+t.get('operator','')):return True
    return bool(rail(plain(t.get('name:ko') or t.get('name')),p))

def plain(name):
    t=re.sub(r'\s|\(.*?\)','',name or '').replace('·','.')
    return '서울' if t=='서울역' else re.sub(r'(?<=..)역$','',t)

class Near:
    """Points in a grid of small cells."""
    def __init__(self,size=CELL):self.size=size;self.grid=defaultdict(list)
    def cell(self,p):return math.floor(p[0]/self.size),math.floor(p[1]/self.size)
    def add(self,p,v):self.grid[self.cell(p)].append((p,v))
    def around(self,p,reach=1):
        a,b=self.cell(p)
        for i in range(a-reach,a+reach+1):
            for j in range(b-reach,b+reach+1):yield from self.grid.get((i,j),())

class Paths:
    def __init__(self):self.at=[];self.next=[];self.grid=defaultdict(list)
    def node(self,p):self.at.append(p);self.next.append([]);return len(self.at)-1
    def join(self,a,b):
        p,q=self.at[a],self.at[b];d=metres(p,q);self.next[a].append((b,d));self.next[b].append((a,d))
        n=max(1,int(d/100)+1)
        for c in {(math.floor((p[0]+(q[0]-p[0])*i/n)/CELL),math.floor((p[1]+(q[1]-p[1])*i/n)/CELL)) for i in range(n+1)}:self.grid[c].append((a,b,d))
    def spots(self,p,far=GAP):
        """[(gap, a, b, metres to a, metres to b)] of the paths around a point, nearest first."""
        i,j=math.floor(p[0]/CELL),math.floor(p[1]/CELL);k=math.cos(p[0]*math.pi/180);out=[];seen=set()
        for x in range(i-1,i+2):
            for y in range(j-1,j+2):
                for e in self.grid.get((x,y),()):
                    if e in seen:continue
                    seen.add(e);a,b,d=e;u,v=self.at[a],self.at[b]
                    dx,dy=(v[1]-u[1])*k,v[0]-u[0];l=dx*dx+dy*dy
                    t=0 if not l else min(1,max(0,((p[1]-u[1])*k*dx+(p[0]-u[0])*dy)/l))
                    g=metres(p,(u[0]+dy*t,u[1]+(v[1]-u[1])*t))
                    if g<=far:out.append((g,a,b,d*t,d*(1-t)))
        return sorted(out)
    def reach(self,starts,limit=LIMIT,near=150):
        """{node: metres} walked from any of the starting points."""
        dist={};heap=[]
        for p in starts:
            s=self.spots(p,near)
            if s:g,a,b,x,y=s[0];heap+=[(g+x,a),(g+y,b)]
        heapq.heapify(heap)
        while heap:
            d,n=heapq.heappop(heap)
            if n in dist or d>limit:continue
            dist[n]=d
            for m,l in self.next[n]:
                if m not in dist and d+l<=limit:heapq.heappush(heap,(d+l,m))
        return dist

def read(pbf,near):
    """(paths, entrances, city stations) of an extract; paths only where near(point) holds."""
    import osmium
    P=Paths();doors=[];stations=[];ids={}
    for o in osmium.FileProcessor(pbf,osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('highway','railway')):
        t=dict(o.tags)
        if o.is_node():
            if t.get('railway') in('subway_entrance','train_station_entrance'):doors.append((o.lat,o.lon))
            elif urban(t,(o.lat,o.lon)) and (t.get('name:ko') or t.get('name')):stations.append((plain(t.get('name:ko') or t['name']),(o.lat,o.lon),line(t,(o.lat,o.lon))))
        elif walkable(t):
            old=None
            for n in o.nodes:
                if not n.location.valid():old=None;continue
                p=(n.lat,n.lon)
                if n.ref not in ids:
                    if not near(p):old=None;continue
                    ids[n.ref]=P.node(p)
                i=ids[n.ref]
                if old is not None and old!=i:P.join(old,i)
                old=i
    return P,doors,stations

def places(app):
    """Every position the app publishes, as it is written there."""
    out=set()
    for f in sorted((app/'nat').glob('*.json')):
        d=json.loads(f.read_text())
        for e in d if isinstance(d,list) else ():
            p=isinstance(e,dict) and e.get('ll')
            if p:out.add((p[0],p[1]))
    return out

def complete(official,found):
    """The official stations plus the city stations only the map knows."""
    out=[[n,L,a,b] for n,L,a,b in official];added=[]
    for n,p,line in found:
        if any(metres((s[2],s[3]),p)<(1500 if s[0]==n else 120) for s in out):continue
        out.append([n,[line] if line else [],round(p[0],5),round(p[1],5)]);added.append(n)
    return out,added

def minutes(P,stations,doors,homes,limit=LIMIT,top=4,near=150,snap=None):
    """{home: [[station number, minutes], ...]} with the nearest ones first."""
    S=Near(.01)
    for i,s in enumerate(stations):S.add((s[2],s[3]),i)
    mine=defaultdict(list)
    for p in doors:
        d,i=min(((metres(p,q),i) for q,i in S.around(p)),default=(9e9,None))
        if d<=DOOR:mine[i].append(p)
    H=Near(.01)
    for p in homes:H.add(p,p)
    snap={} if snap is None else snap;out=defaultdict(list)
    for i,s in enumerate(stations):
        at=(s[2],s[3]);L=[p for q,p in H.around(at,3) if metres(at,p)<=limit+DOOR]
        if not L:continue
        dist=P.reach(mine[i] or [at],limit,near)
        for p in L:
            if p not in snap:snap[p]=P.spots(p)
            for g,a,b,x,y in snap[p]:
                d=min(dist.get(a,9e9)+x,dist.get(b,9e9)+y)+g
                if d<9e8:
                    if d<=limit:out[p].append((d,i))
                    break
    return {p:[[i,max(1,math.ceil(d/PACE))] for d,i in sorted(v)[:top]] for p,v in out.items()},mine

def regions(app):
    """{number of the nationwide file: positions in it}, so that a phone only loads the area it is looking at."""
    out=defaultdict(set)
    for f in sorted((app/'nat').glob('*.json')):
        n=re.fullmatch(r'o?(\d+)',f.stem)
        if n:out[n[1]]|={tuple(e['ll']) for e in json.loads(f.read_text()) if e.get('ll')}
    return out

LEVELS=(('초등학교',2),('중학교',1),('고등학교',1))
def school_files(P,schools,parts,snap=None):
    """{number: {'s': [[name, first letter of the level, lat, lng], ...], 'at': {home: [school, minutes, ...]}}}, by level
    and then by distance. A home that no path reaches is left out, one without a school in reach gets an empty list."""
    homes=set().union(*parts.values());snap={} if snap is None else snap;found=defaultdict(list)
    for kind,top in LEVELS:
        L=[[s[0],kind[0],s[3],s[4]] for s in schools if s[1]==kind]
        for p,v in minutes(P,L,[],homes,SCHOOL,top,GAP,snap)[0].items():found[p]+=[(L[i],m) for i,m in v]
    out={}
    for n,at in parts.items():
        used={};row={}
        for p in sorted(at):
            if p not in snap:snap[p]=P.spots(p)
            if snap[p]:row[f'{p[0]},{p[1]}']=[x for s,m in found.get(p,()) for x in(used.setdefault(tuple(s),len(used)),m)]
        out[n]={'s':[list(s) for s in used],'at':row}
    return out

def main(pbf,app=Path('app')):
    official=json.loads((app/'facts/stations.json').read_text());homes=places(app)
    H=Near(.02)
    for p in homes:H.add(p,1)
    cells=set(H.grid);wide={(a+i,b+j) for a,b in cells for i in(-1,0,1) for j in(-1,0,1)}
    P,doors,found=read(pbf,lambda p:H.cell(p) in wide)
    snap={};stations,added=complete(official,found);out,mine=minutes(P,stations,doors,homes,snap=snap)
    # A home with a station nearby but no way there within half an hour is written with nothing, so that it is not
    # mistaken for one that has not been looked at yet.
    used=sorted({i for v in out.values() for i,_ in v});S=Near(.01);at={}
    for s in stations:S.add((s[2],s[3]),1)
    for p in sorted(homes):
        if p in out:at[f'{p[0]},{p[1]}']=[x for i,m in out[p] for x in(i,m)]
        elif any(metres(p,q)<=LIMIT for q,_ in S.around(p,3)):at[f'{p[0]},{p[1]}']=[]
    info={'homes':len(homes),'near':len(out),'stations':len(stations),'doors':sum(map(len,mine.values())),'without':sum(1 for i in used if not mine.get(i)),'added':sorted(set(added)),'nodes':len(P.at)}
    schools=school_files(P,json.loads((app/'facts/schools.json').read_text()),regions(app),snap)
    info['schools']=sum(len(v['s']) for v in schools.values());info['near_school']=sum(1 for v in schools.values() for x in v['at'].values() if x)
    return {'st':stations,'at':at},schools,info

if __name__=='__main__':
    app=Path(sys.argv[2] if len(sys.argv)>2 else 'app');data,schools,info=main(sys.argv[1],app)
    print(json.dumps(info,ensure_ascii=False))
    # A broken extract must not empty the file people are using.
    target=app/'facts/walk.json';old=json.loads(target.read_text())['at'] if target.exists() else {}
    if len(data['at'])<max(1000,len(old)*.9):sys.exit('too few homes, kept the last file')
    target.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    (app/'facts/school').mkdir(exist_ok=True)
    for n,v in schools.items():
        target=app/f'facts/school/{n}.json';old=json.loads(target.read_text())['at'] if target.exists() else {}
        if len(v['at'])<len(old)*.9:sys.exit(f'too few homes near schools in {n}, kept the last file')
        target.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))

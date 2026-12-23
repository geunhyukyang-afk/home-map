"""Place complexes on the map from the national shop list, whose coordinates may be stored and republished.

A lot with a shop on it takes that shop's position. Otherwise the position is estimated between shops with
nearby building numbers on the same road, and marked as an estimate."""
import bisect,csv,io,math,re,statistics,zipfile
from collections import defaultdict

LAT,LON=111000,88800
def metres(a,b):return math.hypot((a[0]-b[0])*LAT,(a[1]-b[1])*LON)
def middle(v):return statistics.median(p[0] for p in v),statistics.median(p[1] for p in v)

def lot(text):
    """'산 12-3' -> '2' + '0012' + '0003', the tail of an official parcel number."""
    m=re.fullmatch(r'(산\s*)?(\d{1,4})(?:-(\d{1,4}))?',(text or '').strip())
    return m and f"{2 if m[1] else 1}{int(m[2]):04d}{int(m[3] or 0):04d}"

def road(text):
    """'청평면 여울길 12-3' -> ('여울길', 12, 3)"""
    m=re.search(r'(\S+(?:로|길))\s+(?:지하\s*)?(\d+)(?:-(\d+))?$',(text or '').strip())
    return m and (m[1],int(m[2]),int(m[3] or 0))

def read(path):
    """({parcel: point}, {(district, road): {(number, branch): point}}, rows, month)"""
    lots,roads,n,month=defaultdict(list),defaultdict(list),0,''
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            if not i.filename.lower().endswith('.csv'):continue
            month=max(month,*re.findall(r'_(20\d{4})\.csv',i.filename),'')
            with z.open(i) as f:
                for r in csv.DictReader(io.TextIOWrapper(f,'utf-8-sig')):
                    n+=1
                    try:p=float(r['위도']),float(r['경도'])
                    except ValueError:continue
                    if not (32<p[0]<39 and 124<p[1]<132):continue
                    if re.fullmatch(r'\d{19}',r['지번코드']):lots[r['지번코드']].append(p)
                    name=(r['도로명'].split() or [''])[-1]
                    if name and r['건물본번지'].isdigit():
                        roads[r['법정동코드'][:5],name,int(r['건물본번지']),int(r['건물부번지'] or 0)].append(p)
    streets=defaultdict(dict)
    for (c,name,a,b),v in roads.items():streets[c,name][a,b]=middle(v)
    return {k:middle(v) for k,v in lots.items()},streets,n,month

def between(street,a,same_side,step,gap):
    """Point for building a on the straight line between the nearest numbered buildings before and after it."""
    line=sorted((m,p) for (m,s),p in street.items() if s==0 and (not same_side or m%2==a%2))
    i=bisect.bisect([m for m,_ in line],a)
    if not 0<i<len(line):return None
    (m,p),(n,q)=line[i-1],line[i]
    if n-m>step or metres(p,q)>gap:return None
    t=(a-m)/(n-m);return p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t

def tight(points):
    """The middle of points that all sit within 150 m of it, else None."""
    if not points:return None
    m=middle(points);return m if max(metres(p,m) for p in points)<=150 else None

def near(street,a,reach,main_only):
    c=sorted((abs(m-a),m,s) for m,s in street if abs(m-a)<=reach and not (main_only and s))
    # One building far from its neighbours, such as a shipyard gate, says nothing about the next number.
    if not c or len(c)>1 and metres(street[c[0][1:]],street[c[1][1:]])>500:return None
    return street[c[0][1:]]

def beside(street,a,b):
    """(point, kind) for building a-b on a road, tried from the most to the least accurate way."""
    p=street.get((a,b))
    if p:return p,1
    p=(tight([q for (m,_),q in street.items() if m==a]) or between(street,a,True,20,250)
        or between(street,a,False,1e9,400) or near(street,a,6,True) or near(street,a,12,False))
    return p and (p,2)

def place(want,lots,streets):
    """want: {(동코드10, 지번): 도로명주소 or ''} -> {(동코드10, 지번): (lat, lon, kind)}; 1 same lot or building, 2 estimate.
    When the lot and the road point to places over 300 m apart one of them is wrong, so the complex is left out."""
    out={};mains=defaultdict(list)
    for k,p in lots.items():mains[k[:15]].append(p)
    for (code,jibun),address in want.items():
        tail=lot(jibun);p=tail and lots.get(code+tail);by_lot=(p,1) if p else None
        if tail and not p and (p:=tight(mains.get(code+tail[:5]))):by_lot=p,2
        r=road(address);street=r and streets.get((code[:5],r[0]))
        by_road=beside(street,r[1],r[2]) if street else None
        if by_lot and by_road and metres(by_lot[0],by_road[0])>300:continue
        best=min((x for x in (by_lot,by_road) if x),key=lambda x:x[1],default=None)
        if best:(la,lo),kind=best;out[code,jibun]=(round(la,5),round(lo,5),kind)
    return out

def codes(homes):
    """{(district, town name): 동코드10}, with the short town name only where it is unique in the district."""
    found=defaultdict(set)
    for table in homes.values():
        for code,(name,_) in table.items():
            found[code[:5],name].add(code);found[code[:5],name.split()[-1]].add(code)
    return {k:next(iter(v)) for k,v in found.items() if len(v)==1}

def wanted(homes,trades,towns):
    want={}
    for table in homes.values():
        for code,(_,rows) in table.items():
            for r in rows:want.setdefault((code,r[0]),r[6])
    for e in trades:
        code=towns.get((e['sg'],e.get('um') or e['rg'].split()[-1]))
        if code and lot(e.get('jb')):want.setdefault((code,e['jb']),'')
    return want

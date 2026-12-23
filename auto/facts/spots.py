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
    """({parcel: point}, {(district, road): {(number, branch): point}}, rows)"""
    lots,roads,n=defaultdict(list),defaultdict(list),0
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            if not i.filename.lower().endswith('.csv'):continue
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
    return {k:middle(v) for k,v in lots.items()},streets,n

def along(street,a,b):
    """Point for building a-b from the nearest numbered buildings on the same road, or None when they are far apart."""
    if (a,b) in street:return street[a,b]
    same=[p for (m,_),p in street.items() if m==a]
    if same:
        if max(metres(p,q) for p in same for q in same)<=150:return middle(same)
        return None
    # Odd and even numbers face each other, so neighbours are taken from the same side first.
    side=sorted((m,p) for (m,s),p in street.items() if s==0 and m%2==a%2)
    i=bisect.bisect([m for m,_ in side],a)
    if 0<i<len(side):
        (m,p),(n,q)=side[i-1],side[i]
        if n-m<=20 and metres(p,q)<=250:
            t=(a-m)/(n-m);return p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t
    return None

def place(want,lots,streets):
    """want: {(동코드10, 지번): 도로명주소 or ''} -> {(동코드10, 지번): (lat, lon, kind)}; 1 same lot, 2 estimate."""
    out={}
    for (code,jibun),address in want.items():
        tail=lot(jibun);p=tail and lots.get(code+tail);kind=1
        if not p:
            r=road(address);street=r and streets.get((code[:5],r[0]));p=street and along(street,r[1],r[2]);kind=2
            if p and (r[1],r[2]) in street:kind=1
        if p:out[code,jibun]=(round(p[0],5),round(p[1],5),kind)
    return out

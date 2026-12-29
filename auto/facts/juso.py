"""Positions from the government address service (행정안전부 주소정보, 이용허락범위 제한 없음).

Used only for complexes whose position still comes from an old Kakao search and that no other public source covers.
It takes two approval keys: one finds the building on a lot, the other gives that building's entrance."""
import json,re,time,urllib.parse,urllib.request
from collections import defaultdict

FIND='https://business.juso.go.kr/addrlink/addrLinkApi.do'
SPOT='https://business.juso.go.kr/addrlink/addrCoordApi.do'

class Refused(Exception):pass

def call(url,**q):
    data=urllib.parse.urlencode({**q,'resultType':'json'}).encode()
    with urllib.request.urlopen(urllib.request.Request(url,data),timeout=20) as r:got=json.load(r)['results']
    code=str(got['common']['errorCode'])
    # The message is left out because it could repeat what was sent, the key included.
    if code!='0':raise Refused(code)
    return got.get('juso') or []

def split(jibun):
    m=re.fullmatch(r'(산\s*)?(\d{1,4})(?:-(\d{1,4}))?',(jibun or '').strip())
    return m and (1 if m[1] else 0,int(m[2]),int(m[3] or 0))

def on_lot(rows,area,jibun):
    """Buildings on exactly that lot in that area. Two areas with the same short name cannot be told apart, so none is taken."""
    want=split(jibun);out=[]
    if not want:return []
    for r in rows:
        if (int(r.get('mtYn') or 0),int(r['lnbrMnnm']),int(r.get('lnbrSlno') or 0))!=want:continue
        words=' '.join(str(r.get(k) or '') for k in ('siNm','sggNm','emdNm','liNm')).split()
        if all(any(w.startswith(a) for w in words) for a in area.split()):out.append(r)
    return out if len({r['admCd'] for r in out})==1 else []

def point(area,jibun,find,spot,turn):
    """(lat, lon) of the lot, or None. The buildings of one complex must sit together."""
    seen=set();got=[]
    for r in on_lot(find(f'{area} {jibun}'),area,jibun):
        q={k:str(r.get(k) or 0) for k in ('admCd','rnMgtSn','udrtYn','buldMnnm','buldSlno')};k=tuple(q.values())
        if k in seen or len(seen)>=12:continue
        seen.add(k)
        for p in spot(q)[:1]:
            if p.get('entX') and p.get('entY'):got.append(turn(float(p['entX']),float(p['entY'])))
    if not got:return None
    m=[sorted(v)[len(v)//2] for v in zip(*got)]
    far=max(((p[0]-m[0])*111000)**2+((p[1]-m[1])*88800)**2 for p in got)**.5
    return (round(m[0],5),round(m[1],5)) if far<=500 and 32<m[0]<39 and 124<m[1]<132 else None

def left(entries):
    """{(district, town): {lot: area}} for complexes still on an old Kakao position."""
    out=defaultdict(dict)
    for e in entries:
        if e.get('ll') and not e.get('spot') and split(e.get('jb')):out[e['sg'],e.get('um') or e['rg'].split()[-1]][e['jb']]=e['rg']
    return out

def gather(entries,have,find_key,spot_key,seconds=900,wait=.12,ask=call,turn=None):
    """Adds {district: {town: {lot: [lat, lon] or 0}}} to have; 0 means asked and not found."""
    if turn is None:
        from pyproj import Transformer
        t=Transformer.from_crs(5179,4326);turn=lambda x,y:t.transform(x,y)
    def slow(url,key,**q):time.sleep(wait);return ask(url,confmKey=key,**q)
    end=time.monotonic()+seconds;n=0
    for (sg,town),lots in left(entries).items():
        for jibun,area in lots.items():
            if jibun in have.get(sg,{}).get(town,{}) or time.monotonic()>end:continue
            p=point(area,jibun,lambda k:slow(FIND,find_key,keyword=k,currentPage=1,countPerPage=100),lambda q:slow(SPOT,spot_key,**q),turn)
            have.setdefault(sg,{}).setdefault(town,{})[jibun]=list(p) if p else 0;n+=1
    return n

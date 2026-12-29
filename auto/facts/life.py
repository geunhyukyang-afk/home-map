"""How it is to live at a published home: how many places to eat and drink stand around it, and how far the everyday
places are. Counts only; what they mean is decided in app/live.js.
A home's position is right to about 60 m (see spots in index.json), so distances are kept in steps of 50 m."""
import csv,io,math,zipfile
from collections import Counter,defaultdict
if __package__:from .spots import metres
else:from spots import metres

RULE=1
CELL=.005        # degrees, about 500 m
EAT,NIGHT=300,150  # metres: a few minutes on foot, and near enough to be heard
FAR=1500         # nothing further is written down

def sort(r):
    """'f' a place to eat, 'c' a cafe, 'n' a nightclub, hostess bar or singing room, 'b' any other bar, or None."""
    big,mid,small=(r.get(k) or '' for k in('상권업종대분류명','상권업종중분류명','상권업종소분류명'));s=small.replace(' ','')
    if '노래방' in s or '노래연습장' in s or '유흥주점' in s:return 'n'
    if big!='음식':return None
    if '주점' in mid or '주점' in s or '생맥주' in s:return 'b'
    if '비알코올' in mid or '카페' in s:return 'c'
    return None if '구내식당' in s else 'f'

def taste(path):
    """([(kind, lat, lon)], {kind: {name of the smallest class: count}}) from the national shop list."""
    out=[];seen=defaultdict(Counter)
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            if not i.filename.lower().endswith('.csv'):continue
            with z.open(i) as f:
                for r in csv.DictReader(io.TextIOWrapper(f,'utf-8-sig')):
                    k=sort(r)
                    if not k:continue
                    try:out.append((k,float(r['위도']),float(r['경도'])))
                    except ValueError:continue
                    seen[k][r['상권업종소분류명']]+=1
    return out,seen

class Grid:
    def __init__(self,points):
        self.at=defaultdict(list)
        for p in points:self.at[math.floor(p[0]/CELL),math.floor(p[1]/CELL)].append(p)
    def around(self,p,far):
        n=math.ceil(far/(CELL*88800));a,b=math.floor(p[0]/CELL),math.floor(p[1]/CELL)
        for i in range(a-n,a+n+1):
            for j in range(b-n,b+n+1):yield from self.at.get((i,j),())
    def count(self,p,far):return sum(metres(p,q)<=far for q in self.around(p,far))
    def first(self,p,far=FAR):
        """Steps of 50 m to the nearest one, 0 when none is within reach."""
        for reach in(far/3,far):
            d=min((metres(p,q) for q in self.around(p,reach)),default=9e9)
            if d<=reach:return max(1,round(d/50))
        return 0

NEAREST='mdpk'   # supermarket, doctor, pharmacy, park; the last number is a large store
def rows(tastes,items,parts):
    """{number: {'lat,lon': [eat, cafe, night, bar, supermarket, doctor, pharmacy, park, large store]}}"""
    by={k:Grid([(a,b) for t,a,b in tastes if t==k]) for k in 'fcnb'}
    near={k:Grid([(i[2],i[3]) for i in items if i[0]==k]) for k in NEAREST}
    large=Grid([(i[2],i[3]) for i in items if i[0] in('대형마트','백화점','쇼핑몰')])
    return {n:{f'{p[0]},{p[1]}':[by['f'].count(p,EAT),by['c'].count(p,EAT),by['n'].count(p,NIGHT),by['b'].count(p,NIGHT)]
        +[near[k].first(p) for k in NEAREST]+[large.first(p)] for p in sorted(at)} for n,at in parts.items()}

def spread(out):
    """Where the quarters fall, to set the limits in app/live.js by."""
    L=[v for t in out.values() for v in t.values()];n=len(L)
    return [[sorted(v[i] for v in L)[int(n*q)] for q in(.1,.25,.5,.75,.9)] for i in range(9)] if n else []

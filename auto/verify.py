"""Once a day: the published trades of some districts against a fresh copy of the ministry's source.
Every district comes round in about a month. The result is app/nat/verify.json, shown on the admin page.
Prints public trade values only: never a key or a request address. Published trades are never changed here;
the hourly collection replaces a corrected or cancelled one by itself."""
import collections,glob,json,os,random,sys,time,urllib.error,urllib.parse,urllib.request
from datetime import datetime
from pathlib import Path
from xml.sax.saxutils import escape
from fetch import KST,URL
from paging import ProviderError,collect,parse
OUT=Path('app/nat/verify.json')
EACH={'x':10,'xv':4}

def homes(villa):
    out=[]
    # The u files hold complexes with real trades but no confirmed place.
    for name in (('v','uv') if villa else ('','u')):
        for f in sorted(glob.glob(f'app/nat/{name}[0-9]*.json')):out+=json.load(open(f))
    return out
def months(now):
    """This month and the two before it. The app keeps every trade of that span (areas.by_area)."""
    n=now.year*12+now.month-1
    return [f'{(n-k)//12}{(n-k)%12+1:02}' for k in (2,1,0)]
def turn(codes,day,n):
    """n districts for this day. The order is fixed, so the whole country comes round before any repeats."""
    L=sorted(codes);random.Random(20261227).shuffle(L);at=day*n%len(L)
    return (L+L)[at:at+n]
def groups(a,first):
    """(area, trade) of every published size since the first compared day."""
    for ar,rows in [(a['ar'],a['tr'])]+[(s[0],s[4]) for s in a.get('sz',[])]:
        for t in rows:
            if t[0]>=first:yield float(ar),(t[0],t[1],t[2],int(len(t)>3 and t[3]==1))
# Older rows keep only the last word of the town: '교항리' for '옥포읍 교항리'.
def key(a):return a['sg'],(a.get('um') or a['rg']).split(' ')[-1],a.get('jb',''),a['n']
def source(paths,villa):
    live=collections.defaultdict(collections.Counter);gone=collections.defaultdict(collections.Counter)
    for p in paths:
        for it in parse(Path(p).read_bytes())[2]:
            g=lambda k:escape((it.findtext(k) or '').strip())
            day=f"{int(g('dealYear'))%100:02}.{int(g('dealMonth')):02}.{int(g('dealDay')):02}"
            row=(float(g('excluUseAr')),(day,int(g('floor') or 0),int(g('dealAmount').replace(',','')),int(g('dealingGbn')=='직거래')))
            k=(g('sggCd'),g('umdNm').split(' ')[-1],g('jibun'),g('mhouseNm' if villa else 'aptNm'))
            (gone if g('cdealDay') or g('cdealType') else live)[k][row]+=1
    return live,gone
def compare(L,live,gone,first):
    """same: equal in value, floor, area, day and direct mark. left: published but cancelled at the source.
    gone: published but not at the source. new: at the source but not published yet."""
    r=collections.Counter(same=0,left=0,gone=0,new=0);bad=[];app=collections.defaultdict(collections.Counter)
    for a in L:app[key(a)].update(groups(a,first))
    for k in app.keys()|live.keys():
        a,b=app.get(k,collections.Counter()),live.get(k,collections.Counter());r['same']+=sum((a&b).values())
        for row,n in (a-b).items():
            why='left' if gone.get(k,{}).get(row) else 'gone';r[why]+=n;bad.append((why,k,row))
        for row,n in (b-a).items():r['new']+=n;bad.append(('new',k,row))
    return r,bad
def main(request,now,codes):
    M=months(now);first=f'{M[0][2:4]}.{M[0][4:]}.01';total=collections.Counter();done=[];miss=0;every=[]
    for kind,n in EACH.items():
        villa=kind=='xv';H=homes(villa);Path('auto/'+kind).mkdir(exist_ok=True)
        for sg in turn(codes,now.toordinal(),n):
            paths=[]
            for m in M:
                p=Path(f'auto/{kind}/{sg}-{m}.xml')
                for go in range(3):
                    try:collect(lambda page:request(p,page),p);paths.append(p);break
                    except ProviderError:raise
                    except Exception as e:
                        # Type only: the request address holds the key.
                        if go==2:print('못 받음',sg,m,type(e).__name__)
                        time.sleep(3*(go+1))
            if len(paths)<len(M):miss+=1;continue
            r,bad=compare([a for a in H if a['sg']==sg],*source(paths,villa),first);total+=r;every+=bad;done.append(sg)
            print('빌라' if villa else '아파트',' '.join(codes[sg][:2]),dict(r),flush=True)
    for b in every[:60]:print('   ',b[0],*b[1],b[2])
    if not done:raise SystemExit('원자료를 한 곳도 받지 못함')
    return dict(at=now.strftime('%y.%m.%d %H:%M'),first=first,places=len(done),miss=miss,**{k:total[k] for k in ('same','left','gone','new')})
if __name__=='__main__':
    now=datetime.now(KST);old=json.loads(OUT.read_text()) if OUT.exists() else {}
    if '--again' not in sys.argv and old.get('at','')[:8]==now.strftime('%y.%m.%d'):print('오늘은 이미 견줌');raise SystemExit
    shared=os.getenv('DATA_GO_KR_KEY','').strip()
    def request(p,page):
        cd,ym=p.stem.split('-');k=os.getenv('TRADE_KEY' if p.parent.name=='x' else 'VILLA_KEY','').strip() or shared
        q=urllib.parse.urlencode(dict(serviceKey=urllib.parse.unquote(k),LAWD_CD=cd,DEAL_YMD=ym,numOfRows=1000,pageNo=page))
        try:
            with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+URL[p.parent.name]+'?'+q,timeout=20) as r:return r.read().decode('utf-8-sig')
        except urllib.error.HTTPError as e:
            if e.code in (401,403,429):raise ProviderError(f'접근 거부나 한도 {e.code}') from None
            raise RuntimeError('HTTP') from None
    got=main(request,now,json.load(open('auto/codes.json')))
    OUT.write_text(json.dumps(got,separators=(',',':')));print(json.dumps(got))
    # A few can differ for an hour or so after the source changes. More than that is a fault in the collection.
    if got['left']+got['gone']>max(3,got['same']//200):print('::warning::앱에만 남은 거래가 많음')

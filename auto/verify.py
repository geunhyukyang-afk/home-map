"""Read-only check: the published trades of sampled districts against the ministry's source.
Prints counts and public trade values only. Never prints a key or a request address, never writes app data."""
import collections,glob,json,os,random,re,time,urllib.error,urllib.parse,urllib.request
from pathlib import Path
from xml.sax.saxutils import escape
from fetch import URL
from paging import ProviderError,collect,parse
MONTHS=['202610','202611','202612']
FIRST='26.10.01'

def homes(villa):
    out=[]
    for f in sorted(glob.glob('app/nat/'+('v' if villa else '')+'[0-9]*.json')):out+=json.load(open(f))
    return out
def groups(a):
    """(area, trade) of every published size since the first compared day."""
    for ar,rows in [(a['ar'],a['tr'])]+[(s[0],s[4]) for s in a.get('sz',[])]:
        for t in rows:
            if t[0]>=FIRST:yield float(ar),(t[0],t[1],t[2],int(len(t)>3 and t[3]==1))
def key(a):return a['sg'],a.get('um') or a['rg'].split(' ')[-1],a.get('jb',''),a['n']
def pick(L,places,rnd):
    """One home for each place, cycling through the cheap, middle and expensive third of that place."""
    out=[]
    for i,p in enumerate(places):
        C=sorted((a for a in L if a['sg'].startswith(p) and a['tr'][-1][0]>=FIRST),key=lambda a:(a['tr'][-1][2],a['id']))
        n=len(C)//3;out.append(rnd.choice(C[n*(i%3):n*(i%3+1)] or C))
    return out
def source(paths,villa):
    live=collections.defaultdict(collections.Counter);gone=collections.defaultdict(collections.Counter)
    for p in paths:
        for it in parse(Path(p).read_bytes())[2]:
            g=lambda k:escape((it.findtext(k) or '').strip())
            day=f"{int(g('dealYear'))%100:02}.{int(g('dealMonth')):02}.{int(g('dealDay')):02}"
            row=(float(g('excluUseAr')),(day,int(g('floor') or 0),int(g('dealAmount').replace(',','')),int(g('dealingGbn')=='직거래')))
            k=(g('sggCd'),g('umdNm'),g('jibun'),g('mhouseNm' if villa else 'aptNm'))
            (gone if g('cdealDay') or g('cdealType') else live)[k][row]+=1
    return live,gone
def compare(L,live,gone):
    """Published against source. A published row that is only among cancelled reports is counted on its own."""
    r=collections.Counter();bad=[];seen=set()
    for a in L:
        k=key(a);seen.add(k);app=collections.Counter(groups(a));src=live.get(k,collections.Counter())
        r['같음']+=sum((app&src).values())
        for row,n in (app-src).items():
            why='해제됐는데 남음' if gone.get(k,{}).get(row) else '원자료에 없음'
            r[why]+=n;bad.append((why,k,row))
        for row,n in (src-app).items():r['앱에 없음']+=n;bad.append(('앱에 없음',k,row))
    for k in live.keys()-seen:
        r['앱에 없는 단지의 거래']+=sum(live[k].values())
    r['원자료의 해제']=sum(sum(c.values()) for c in gone.values())
    return r,bad
def main(request):
    rnd=random.Random(20261227);apt,vil=homes(False),homes(True)
    S=[(False,pick(apt,['11','11','41','41','28','26','27','30','43','48'],rnd)),(True,pick(vil,['11','41','28','26'],rnd))]
    print('앱 자료 기준일',json.load(open('app/nat/index.json'))['upd'],'계약일',FIRST,'부터')
    for villa,P in S:
        kind='xv' if villa else 'x';print('\n##','빌라' if villa else '아파트');Path('auto/'+kind).mkdir(exist_ok=True);full={}
        for sg in sorted({a['sg'] for a in P}):
            paths=[]
            for m in MONTHS:
                p=Path(f'auto/{kind}/{sg}-{m}.xml')
                for turn in range(3):
                    try:collect(lambda page:request(p,page),p);paths.append(p);break
                    except ProviderError:raise
                    except Exception as e:
                        # Type only: the request address holds the key.
                        if turn==2:print('못 받음',sg,m,type(e).__name__)
                        time.sleep(3)
            if len(paths)==len(MONTHS):full[sg]=source(paths,villa)
        for a in P:
            if a['sg'] not in full:print('- 확인 못 함',a['rg'],a['n']);continue
            live,gone=full[a['sg']];k=key(a);r,bad=compare([a],{k:live.get(k,collections.Counter())},{k:gone.get(k,collections.Counter())})
            t=a['tr'][-1];print('-',a['rg'],a['n'],f"최근 {t[0]} {t[1]}층 {a['ar']}㎡ {t[2]}만",dict(r))
            for b in bad:print('   ',b[0],b[2])
        total=collections.Counter();every=[]
        for sg,(live,gone) in full.items():
            r,bad=compare([a for a in (vil if villa else apt) if a['sg']==sg],live,gone);total+=r;every+=bad
        print('구 전체',len(full),'곳',dict(total))
        for b in every[:40]:print('   ',b[0],*b[1],b[2])
if __name__=='__main__':
    shared=os.getenv('DATA_GO_KR_KEY','').strip()
    def request(p,page):
        cd,ym=p.stem.split('-');k=os.getenv('TRADE_KEY' if p.parent.name=='x' else 'VILLA_KEY','').strip() or shared
        q=urllib.parse.urlencode(dict(serviceKey=urllib.parse.unquote(k),LAWD_CD=cd,DEAL_YMD=ym,numOfRows=1000,pageNo=page))
        try:
            with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+URL[p.parent.name]+'?'+q,timeout=20) as r:return r.read().decode('utf-8-sig')
        except urllib.error.HTTPError as e:
            if e.code in (401,403,429):raise ProviderError(f'접근 거부나 한도 {e.code}') from None
            raise RuntimeError('HTTP') from None
    main(request)

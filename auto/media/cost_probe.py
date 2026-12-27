"""값 자료가 실제로 어떤 모양인지 한 번 본다."""
import collections,csv,io,json,os,re,sys,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path[:0]=[str(Path(__file__).parent),str(Path(__file__).parents[1]/'facts')]
import collect
OUT=Path('/tmp/probe');OUT.mkdir(exist_ok=True)
for pk in ('3045247','15172358'):
    try:
        b=collect.download(pk,collect.newest(pk))
        for enc in ('utf-8-sig','cp949'):
            try:t=b.decode(enc);break
            except UnicodeDecodeError:t=b.decode('cp949','replace')
        (OUT/f'good-{pk}.csv').write_text(t);R=list(csv.reader(io.StringIO(t)));print(pk,len(R)-1,R[0],R[1:3])
    except Exception as e:print(pk,'실패',type(e).__name__,str(e)[:80])
import tour
key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
T0=__import__('time').time()
def call(way,q,n=3):
    import time
    for i in range(n):
        if time.time()-T0>240:return '시간'
        v=once(way,q)
        if not isinstance(v,str) or v=='HTTPError 429':return v
        time.sleep(2*i+1)
    return v
def once(way,q):
    import urllib.request,urllib.error
    q=dict(q,serviceKey=key,MobileOS='ETC',MobileApp='uriteo',_type='json')
    try:
        with urllib.request.urlopen(tour.API.rsplit('/',1)[0]+'/'+way+'?'+urllib.parse.urlencode(q),timeout=10) as r:d=json.loads(r.read())
        i=(d['response']['body'].get('items') or {}).get('item') or [];return i if isinstance(i,list) else [i]
    except urllib.error.HTTPError as e:return f'HTTPError {e.code}'
    except Exception as e:return type(e).__name__
if key and not isinstance(call('detailIntro2',dict(contentId=126508,contentTypeId=12)),str):
    seoul=[]
    for f in Path('app/facts/tour').glob('37[4-6]_12[67]?.json'):seoul+=json.loads(f.read_text())
    box=[x for x in seoul if 37.43<x[2]<37.7 and 126.8<x[3]<127.18]
    print('서울 둘레 사진 있는 곳',collections.Counter(x[4] for x in box))
    types={}
    for k in ('14','12','15','39'):
        L=call('areaBasedList2',dict(contentTypeId=k,lDongRegnCd='11',numOfRows=1000,pageNo=1))
        if isinstance(L,str):print(k,L);continue
        for x in L if 1 else call('areaBasedList2',dict(contentTypeId=k,lDongRegnCd='11',numOfRows=1000,pageNo=1)):types[str(x['contentid'])]=(k,x['title'],x['mapy'],x['mapx'],x.get('addr1'))
    print('서울 전체',collections.Counter(v[0] for v in types.values()))
    pick=[(i,v) for i,v in types.items() if v[0]=='14'][:450]+[(i,v) for i,v in types.items() if v[0]=='12'][:350]+[(i,v) for i,v in types.items() if v[0]=='15'][:40]+[(i,v) for i,v in types.items() if v[0]=='39'][:30]
    with ThreadPoolExecutor(10) as E:got=list(E.map(lambda p:(p[0],p[1],call('detailIntro2',dict(contentId=p[0],contentTypeId=p[1][0]))),pick))
    (OUT/'intro.json').write_text(json.dumps(got,ensure_ascii=False))
    print(collections.Counter(g[2] for g in got if isinstance(g[2],str)));print('받음',sum(not isinstance(g[2],str) for g in got),'/',len(got))
    st=call('areaBasedList2',dict(contentTypeId='32',lDongRegnCd='11',numOfRows=40,pageNo=1))
    if not isinstance(st,str):
        rooms=[(x['title'],x.get('modifiedtime'),call('detailInfo2',dict(contentId=x['contentid'],contentTypeId=32))) for x in st[:25]]
        (OUT/'rooms.json').write_text(json.dumps(rooms,ensure_ascii=False))
    Path('/tmp/probe/ok').write_text('1')
else:sys.exit('관광공사에 닿지 않음')

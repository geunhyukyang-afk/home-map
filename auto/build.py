import os,json,re,glob,hashlib,collections,urllib.request,urllib.parse,time,concurrent.futures as cf
K=os.environ.get('KAKAO_REST_KEY','');C=json.load(open('auto/codes.json'))
SH={'서울특별시':'서울','부산광역시':'부산','대구광역시':'대구','인천광역시':'인천','대전광역시':'대전','울산광역시':'울산','세종특별자치시':'세종','경기도':'경기','강원특별자치도':'강원','충청북도':'충북','충청남도':'충남','전북특별자치도':'전북','경상북도':'경북','경상남도':'경남','제주특별자치도':'제주'}
def sido(cd,full):
    if full in SH:return SH[full]
    return '광주' if cd[:3] in('122','123') else '전남'
G=collections.defaultdict(list)
VK=set()
from fetch import expected,KST,datetime,Path
from paging import parse
from identity import identify
from xml.sax.saxutils import escape
if os.getenv('GITHUB_ACTIONS')=='true' and not Path('auto/window.json').exists():
    print('실거래 수집 미완료 · 마지막 검증 자료 유지')
    raise SystemExit(0)
window=json.load(open('auto/window.json'))
if window!=list(map(str,expected(datetime.now(KST),C))):raise ValueError('missing or stale collection window')
for f in window:
    cd=Path(f).stem[:5];vl='/xv/' in f
    _,n,rows=parse(Path(f).read_bytes())
    if n!=len(rows):raise ValueError('missing page '+f)
    for it in rows:
        def g(k):return escape((it.findtext(k) or '').strip())
        if g('cdealDay') or g('cdealType'):continue
        name=g('mhouseNm' if vl else 'aptNm')
        k=(cd,g('umdNm'),g('jibun'),name)
        if k in G and (k in VK)!=vl:raise ValueError('type collision '+f)
        if vl:VK.add(k)
        dt=datetime(int(g('dealYear')),int(g('dealMonth')),int(g('dealDay')))
        area=float(g('excluUseAr'));price=int(g('dealAmount').replace(',',''))
        if not name or not area>0 or price<=0 or dt.strftime('%Y%m')!=Path(f).stem[-6:]:raise ValueError('invalid transaction '+f)
        G[k].append((area,price,int(g('buildYear') or 0),int(g('floor') or 0),dt.strftime('%y.%m.%d'),g('dealingGbn')=='직거래'))
cand=[];SZ={}
for k,v in G.items():
    from areas import by_area
    result=by_area(v,k in VK)
    if not result:continue
    ar,t,SZ[k]=result
    cand.append((k,ar,t))
print('단지',len(G),'후보',len(cand),flush=True)
OLD={}
for f in glob.glob('app/nat/[0-9]*.json'):
    for e in json.load(open(f)):OLD[e['id']]=e
print('재사용',len(OLD),flush=True)
cutoff=time.monotonic()+900
def kk(u):
    if time.monotonic()>cutoff:raise RuntimeError('address build timeout')
    if not K:return {}
    for t in range(3):
        try:return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'Authorization':'KakaoAK '+K}),timeout=15))
        except Exception:time.sleep(1+t)
    return {}
def one(c):
    (cd,umd,jb,nm),ar,t=c;full=C[cd]
    i0,identity=identify(c[0],c[0] in VK,OLD)
    if i0 in OLD:
        o=dict(OLD[i0]);o.pop('period',None);o.pop('w',None)
        if o['sg']!=cd or o['n']!=nm or (o.get('ty')=='빌라')!=(c[0] in VK):raise ValueError('old id mismatch '+i0)
        o.update(jb=jb,exact=True)
        o.update(identity=identity,yr=t[-1][2],ar=ar,tr=[[x[4],x[3],x[1]] for x in t]);o.pop('sz',None)
        if SZ.get(c[0]):o['sz']=SZ[c[0]]
        sd=sido(cd,full[0])
        if sd=='광주':o['rg']='광주 '+full[1]+' '+umd.split(' ')[-1]
        return sd,o
    d=kk('https://dapi.kakao.com/v2/local/search/address.json?query='+urllib.parse.quote(f'{full[0]} {full[1]} {umd} {jb}')).get('documents') or []
    if not d:return None
    ll=[round(float(d[0]['y']),5),round(float(d[0]['x']),5)]
    sd=sido(cd,full[0]);sg=full[1].split(' ')
    rg=(sg[0].rstrip('시군') if sd in('경기','충남','충북','경남','경북','전남','전북','강원') and len(sg[0])>2 else sd)+(' '+sg[1] if len(sg)>1 else (' '+sg[0] if sd not in('경기','충남','충북','경남','경북','전남','전북','강원','세종') else ''))+' '+umd.split(' ')[-1]
    e=dict(id=i0,identity=identity,n=nm,rg=rg.strip(),ll=ll,yr=t[-1][2],ar=ar,tr=[[x[4],x[3],x[1]] for x in t],nat=1,sg=cd)
    s=kk(f'https://dapi.kakao.com/v2/local/search/category.json?category_group_code=SW8&x={ll[1]}&y={ll[0]}&radius=3000&sort=distance&size=1').get('documents') or []
    if s:
        n0=s[0]['place_name'].split(' ')[0];e['st']=n0[:-1] if n0.endswith('역') else n0
    if SZ.get(c[0]):e['sz']=SZ[c[0]]
    e.update(jb=jb,exact=True)
    if c[0] in VK:e['ty']='빌라'
    return sd,e
out=collections.defaultdict(list);done=0
with cf.ThreadPoolExecutor(8) as ex:
    for r in ex.map(one,cand):
        done+=1
        if done%1000==0:print(done,flush=True)
        if r:out[r[0]].append(r[1])
os.makedirs('app/nat',exist_ok=True);idx={}
ORD=['서울','경기','인천','부산','대구','광주','대전','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주']
seen=set()
oldcounts=collections.Counter(o['sg'] for o in OLD.values())
newcounts=collections.Counter()
for rows in out.values():
    for a in rows:
        if a['id'] in seen:raise ValueError('duplicate id '+a['id'])
        seen.add(a['id']);newcounts[a['sg']]+=1
        x,y=a['ll']
        if not (32<x<39 and 124<y<132 and a['tr']):raise ValueError('location or missing history')
if not seen or len(seen)<.95*len(OLD) or any(newcounts[k]==0 or (n>=20 and newcounts[k]<.8*n) for k,n in oldcounts.items()):
    raise RuntimeError('large data reduction, review before publishing')
print('No mapped coordinates',len(cand)-len(seen))
for i,sd in enumerate(ORD):
    out[sd].sort(key=lambda a:a['id'])
    L=out.get(sd,[]);json.dump(L,open(f'app/nat/{i}.json','w'),ensure_ascii=False,separators=(',',':'))
    sgs=collections.defaultdict(lambda:[0,0,0,[]])
    for e in L:
        s=sgs[e['sg']];s[0]+=1;s[1]+=e['ll'][0];s[2]+=e['ll'][1];s[3].append(e['tr'][-1][2])
    idx[sd]={'f':i,'n':len(L),'sg':{k:[' '.join(C[k][1].split()),v[0],round(v[1]/v[0],3),round(v[2]/v[0],3),sorted(v[3])[len(v[3])//2]] for k,v in sgs.items()}}
aliases={'7867d2f79eec6ecdd5960333d999c6c6e1f76e0b1b9f2f1dcd725e97745fa3c3':'gksi','c7bddfb068377a32aec59a6851acd5925ad4a01c8748ba6acf55e4fa22b45040': 'wbi', '64a4bb4169f27c0f1dcd43354373676a2545da3bebccaefb1e973289c2e56748': 'hwu', '6be2531295f639395488a33e90a0257caea91c4c056b9a07483633cd7a640bd7': 'dsi', '09f7338cc90bc38bdf1b585a14643224284d9b8cef332bcd44734954a421bac8': 'dj3', '22c9c4a34df1a3bb9b28f3bb7853667383568ce465a2576d200fadf244707603': 'pmo', '5ca7ff1fddfe00b3fd3816057e53a5a62478d36ad8407faa45f8cac3f230ecb5': 'hst', '5f9b37774dbdbee1790c682e53c90261fed8582376979c32a1c0081ed8b4943b': 'jlc', '4f0efd6bc159b43f387b2a8b05a3f80e148024eeed47d13636d4f8916f543c92': 'mpb', 'aacff6e3c8c94a70b2e763333d81eb855d7408950536e38845831d7ced7e976e': 'ytd', 'cc4dfb1e151062e3ee2d3881911756c1e570a87d16e86d02e1f4ef7e2057fbf6': 'cwm', 'daaf9c4703c7eda85fae0bfb4bd4341ecadebe9e98b83501f2f7af8826a1b900': 'tgs', '6077ec04fbf4c52ace0eb184cd1753b6515da1b5e289528b6ba5c04a5358a792': 'hie'}
starter=[dict(a,legacy=aliases[a['identity']]) for rows in out.values() for a in rows if a['identity'] in aliases]
json.dump({'exact':True,'starter':starter,'upd':time.strftime('%y.%m.%d',time.gmtime(time.time()+32400)),'d':idx},open('app/nat/index.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:v['n'] for k,v in idx.items()},sum(os.path.getsize(f) for f in glob.glob('app/nat/*.json')))

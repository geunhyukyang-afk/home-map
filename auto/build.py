import os,json,re,glob,hashlib,collections,urllib.request,urllib.parse,time,concurrent.futures as cf
K=os.environ.get('KAKAO_REST_KEY','').strip()
if not K and os.path.exists('worker/wrangler.jsonc'):
    # The login app's client id is already public in this repository and also works for address lookup.
    K=(re.search(r'"KAKAO_REST_KEY"\s*:\s*"([0-9a-f]{32})"',open('worker/wrangler.jsonc').read()) or ['',''])[1]
C=json.load(open('auto/codes.json'))
SH={'서울특별시':'서울','부산광역시':'부산','대구광역시':'대구','인천광역시':'인천','대전광역시':'대전','울산광역시':'울산','세종특별자치시':'세종','경기도':'경기','강원특별자치도':'강원','충청북도':'충북','충청남도':'충남','전북특별자치도':'전북','경상북도':'경북','경상남도':'경남','제주특별자치도':'제주'}
def sido(cd,full):
    if full in SH:return SH[full]
    return '광주' if cd[:3] in('122','123') else '전남'
G=collections.defaultdict(list)
total=skipped=0
from fetch import expected,KST,datetime,Path
from paging import parse,validate_trades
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
        total+=1
        # One malformed report must not hide the rest of the country.
        try:validate_trades(f,[it])
        except ValueError:skipped+=1;continue
        name=g('mhouseNm' if vl else 'aptNm')
        k=(cd,g('umdNm'),g('jibun'),name,vl)
        dt=datetime(int(g('dealYear')),int(g('dealMonth')),int(g('dealDay')))
        area=float(g('excluUseAr'));price=int(g('dealAmount').replace(',',''))
        if not name or not area>0 or price<=0 or dt.strftime('%Y%m')!=Path(f).stem[-6:]:raise ValueError('invalid transaction '+f)
        G[k].append((area,price,int(g('buildYear') or 0),int(g('floor') or 0),dt.strftime('%y.%m.%d'),g('dealingGbn')=='직거래'))
if skipped>max(20,total//200):raise RuntimeError(f'too many malformed trades {skipped}/{total}')
print('거래',total,'제외',skipped,flush=True)
cand=[];SZ={};YR={}
for k,v in G.items():
    from areas import by_area,trade
    result=by_area(v,datetime.now(KST).date())
    if not result:continue
    ar,t,SZ[k],YR[k]=result
    cand.append((k,ar,t))
# Apartments first, then the most recently traded villas, so a stopped run still adds what people look for.
cand.sort(key=lambda c:c[2][-1][4],reverse=True);cand.sort(key=lambda c:c[0][4])
print('단지',len(G),'후보',len(cand),flush=True)
OLD={}
for f in glob.glob('app/nat/[0-9]*.json')+glob.glob('app/nat/v[0-9]*.json'):
    for e in json.load(open(f)):
        if '/v' in f:e.update(exact=True,nat=1,ty='빌라');e.setdefault('identity',e['id'][1:])
        OLD[e['id']]=e
print('재사용',len(OLD),flush=True)
cutoff=time.monotonic()+900
from address import query,locate,Refused
from threading import Event
failed=Event()
# Lots already looked up survive between hourly runs; None means the lot had no single match.
GEO=Path('auto/x/geo.json')
try:geo=json.loads(GEO.read_text())
except (OSError,ValueError):geo={}
later=0
def kk(u):
    if failed.is_set() or time.monotonic()>cutoff:raise RuntimeError('address build stopped')
    try:return query(u,K)
    except Refused:
        failed.set()
        raise
def place(cd,full,umd,jb):
    key='|'.join((cd,umd,jb))
    if key not in geo:
        ll=locate(kk,full[0],full[1],umd,jb,cd);st=''
        if ll:
            s=kk(f'https://dapi.kakao.com/v2/local/search/category.json?category_group_code=SW8&x={ll[1]}&y={ll[0]}&radius=3000&sort=distance&size=1').get('documents') or []
            if s:
                n0=s[0]['place_name'].split(' ')[0];st=n0[:-1] if n0.endswith('역') else n0
        geo[key]=[ll,st] if ll else None
    return geo[key]
def one(c):
    global later
    (cd,umd,jb,nm,vl),ar,t=c;full=C[cd]
    i0,identity=identify(c[0][:4],vl,OLD)
    if i0 in OLD:
        o=dict(OLD[i0]);o.pop('period',None);o.pop('w',None)
        if o['sg']!=cd or o['n']!=nm or (o.get('ty')=='빌라')!=vl:raise ValueError('old id mismatch '+i0)
        o.update(jb=jb,exact=True)
        o.update(identity=identity,yr=t[-1][2],ar=ar,tr=[trade(x) for x in t]);o.pop('sz',None);o.pop('y',None)
        if SZ.get(c[0]):o['sz']=SZ[c[0]]
        if YR.get(c[0]):o['y']=YR[c[0]]
        sd=sido(cd,full[0])
        if sd=='광주':o['rg']='광주 '+full[1]+' '+umd.split(' ')[-1]
        return sd,o
    # 위치를 모르는 단지도 신고된 거래는 사실이다. 좌표 없이 따로 담아 목록과 검색에 먼저 보인다.
    if K:
        try:found=place(cd,full,umd,jb)
        except RuntimeError:later+=1;found=None
    else:later+=1;found=None
    ll,st=found or (None,'')
    sd=sido(cd,full[0]);sg=full[1].split(' ')
    rg=(sg[0].rstrip('시군') if sd in('경기','충남','충북','경남','경북','전남','전북','강원') and len(sg[0])>2 else sd)+(' '+sg[1] if len(sg)>1 else (' '+sg[0] if sd not in('경기','충남','충북','경남','경북','전남','전북','강원','세종') else ''))+' '+umd.split(' ')[-1]
    e=dict(id=i0,identity=identity,n=nm,rg=rg.strip(),ll=ll,yr=t[-1][2],ar=ar,tr=[trade(x) for x in t],nat=1,sg=cd)
    if st:e['st']=st
    if SZ.get(c[0]):e['sz']=SZ[c[0]]
    if YR.get(c[0]):e['y']=YR[c[0]]
    e.update(jb=jb,exact=True)
    if not ll:del e['ll'];e['um']=umd
    if vl:e['ty']='빌라'
    return sd,e
out=collections.defaultdict(list);unplaced=collections.defaultdict(list);done=0
with cf.ThreadPoolExecutor(12) as ex:
    for r in ex.map(one,cand):
        done+=1
        if done%1000==0:print(done,flush=True)
        if r:(out if 'll' in r[1] else unplaced)[r[0]].append(r[1])
GEO.write_text(json.dumps(geo,ensure_ascii=False,separators=(',',':')))
# A complex with no report inside the window keeps its older real trades. If its last trade falls inside
# the window but is gone from the source, it was cancelled or corrected, so it is dropped.
start=min(Path(f).stem[-6:] for f in window)[2:];start=start[:2]+'.'+start[2:]
now_ids={e['id'] for rows in out.values() for e in rows};kept=0
for i,o in OLD.items():
    if i not in now_ids and o.get('identity') and o.get('exact') and o['tr'][-1][0][:5]<start:out[sido(o['sg'],C[o['sg']][0])].append(o);kept+=1
print('최근 신고 없음, 이전 거래 유지',kept,flush=True)
print('위치 확인 다음 차례',later,flush=True)
os.makedirs('app/nat',exist_ok=True);idx={}
from homes import attach
print('세대수와 층수를 이은 단지',sum(attach(e,e.get('ty')=='빌라') for source in (out,unplaced) for rows in source.values() for e in rows),flush=True)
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
hold=len(cand)-len(seen)
changed=dict(at=time.strftime('%y.%m.%d %H:%M',time.gmtime(time.time()+32400)),later=later,hold=hold-later,apt=0,villa=0,addApt=len(seen-OLD.keys()),addVilla=0)
print('No mapped coordinates',hold)
# A district whose complexes all lack coordinates still has real trades. It gets a map position from its schools.
from center import school_places,center
spots=collections.defaultdict(list);SCHOOLS=school_places()
for rows in out.values():
    for a in rows:spots[a['sg']].append(a['ll'])
spots={k:(sum(p[0] for p in v)/len(v),sum(p[1] for p in v)/len(v)) for k,v in spots.items()}
def place_of(sg):
    return center(sg,SCHOOLS,[p for k,p in spots.items() if k[:2]==sg[:2]],C[sg][0][:2])
bare={}
for sg in {e['sg'] for rows in unplaced.values() for e in rows}-spots.keys():
    p=place_of(sg)
    if p:bare[sg]=p
    else:print('자리 못 정함',C[sg],flush=True)
for i,sd in enumerate(ORD):
    out[sd].sort(key=lambda a:a['id'])
    L=out.get(sd,[]);A=[e for e in L if e.get('ty')!='빌라'];V=[e for e in L if e.get('ty')=='빌라']
    changed['apt']+=len(A);changed['villa']+=len(V)
    changed['addVilla']+=sum(e['id'] not in OLD for e in V)
    json.dump(A,open(f'app/nat/{i}.json','w'),ensure_ascii=False,separators=(',',':'))
    # Villas load only when asked for. Fields the app can restore are left out to keep the file small.
    slim=[{k:v for k,v in e.items() if k not in('exact','nat','ty') and not(k=='identity' and e['id']=='n'+v[:32])} for e in V]
    json.dump(slim,open(f'app/nat/v{i}.json','w'),ensure_ascii=False,separators=(',',':'))
    sgs=collections.defaultdict(lambda:[0,0,0,[],0])
    for e in L:
        s=sgs[e['sg']];s[0]+=1;s[1]+=e['ll'][0];s[2]+=e['ll'][1];s[3]+=[e['tr'][-1][2]]*(e.get('ty')!='빌라');s[4]+=e.get('ty')=='빌라'
    # Complexes with real trades but no confirmed coordinates: listed and searchable, never drawn on the map.
    wait=sorted(unplaced[sd],key=lambda a:a['id']);un=collections.Counter()
    wait=[e for e in wait if e['id'] not in seen and (e['sg'] in sgs or e['sg'] in bare)]
    for e in wait:un[e['sg'],e.get('ty')=='빌라']+=1
    for name,villa in (('u',False),('uv',True)):
        rows=[{k:v for k,v in e.items() if k not in('exact','nat','ty') and not(k=='identity' and e['id']=='n'+v[:32])} for e in wait if (e.get('ty')=='빌라')==villa]
        json.dump(rows,open(f'app/nat/{name}{i}.json','w'),ensure_ascii=False,separators=(',',':'))
    idx[sd]={'un':sum(n for (_,v),n in un.items() if not v),'uvn':sum(n for (_,v),n in un.items() if v),'f':i,'n':len(A),'vn':len(V),'sg':{k:[' '.join(C[k][1].split()),v[0],round(v[1]/v[0],3),round(v[2]/v[0],3),sorted(v[3])[len(v[3])//2] if v[3] else None,v[4],un[k,False],un[k,True]] for k,v in sgs.items()}}
    for k in sorted({sg for sg,_ in un}-sgs.keys()):idx[sd]['sg'][k]=[' '.join(C[k][1].split()),0,*bare[k],None,0,un[k,False],un[k,True]]
aliases={'7867d2f79eec6ecdd5960333d999c6c6e1f76e0b1b9f2f1dcd725e97745fa3c3':'gksi','c7bddfb068377a32aec59a6851acd5925ad4a01c8748ba6acf55e4fa22b45040': 'wbi', '64a4bb4169f27c0f1dcd43354373676a2545da3bebccaefb1e973289c2e56748': 'hwu', '6be2531295f639395488a33e90a0257caea91c4c056b9a07483633cd7a640bd7': 'dsi', '09f7338cc90bc38bdf1b585a14643224284d9b8cef332bcd44734954a421bac8': 'dj3', '22c9c4a34df1a3bb9b28f3bb7853667383568ce465a2576d200fadf244707603': 'pmo', '5ca7ff1fddfe00b3fd3816057e53a5a62478d36ad8407faa45f8cac3f230ecb5': 'hst', '5f9b37774dbdbee1790c682e53c90261fed8582376979c32a1c0081ed8b4943b': 'jlc', '4f0efd6bc159b43f387b2a8b05a3f80e148024eeed47d13636d4f8916f543c92': 'mpb', 'aacff6e3c8c94a70b2e763333d81eb855d7408950536e38845831d7ced7e976e': 'ytd', 'cc4dfb1e151062e3ee2d3881911756c1e570a87d16e86d02e1f4ef7e2057fbf6': 'cwm', 'daaf9c4703c7eda85fae0bfb4bd4341ecadebe9e98b83501f2f7af8826a1b900': 'tgs', '6077ec04fbf4c52ace0eb184cd1753b6515da1b5e289528b6ba5c04a5358a792': 'hie'}
starter=[dict(a,legacy=aliases[a['identity']]) for rows in out.values() for a in rows if a['identity'] in aliases]
json.dump({'exact':True,'direct':1,'full':1,'starter':starter,'hold':hold,'upd':time.strftime('%y.%m.%d',time.gmtime(time.time()+32400)),'d':idx},open('app/nat/index.json','w'),ensure_ascii=False,separators=(',',':'))
# Rankings read every sale of the window, not the shortened lists above.
from rank import save as save_rank
by_identity={e['id']:(sd,e) for source in (unplaced,out) for sd,rows in source.items() for e in rows}
places={}
for k,v in G.items():
    hit=by_identity.get(identify(k[:4],k[4],OLD)[0])
    if hit:places[hit[1]['id']]=(hit[0],hit[1]['n'],hit[1]['rg'],hit[1]['sg'],k[4],[[x[0],x[1],x[3],x[4],x[5]] for x in v])
save_rank(places,datetime.now(KST).date(),True)
from report import save as save_report
save_report(places,datetime.now(KST).date())
from fresh import save as save_fresh
save_fresh(places,datetime.now(KST).date())
from low import save as save_low
save_low()
print({k:v['n'] for k,v in idx.items()},sum(os.path.getsize(f) for f in glob.glob('app/nat/*.json')))
changed['addApt']-=changed['addVilla']
Path('auto/x/published.json').write_text(json.dumps(changed))

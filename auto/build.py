import os,json,re,glob,hashlib,collections,urllib.request,urllib.parse,time,concurrent.futures as cf
K=os.environ.get('KAKAO_REST_KEY','');C=json.load(open('auto/codes.json'))
SH={'서울특별시':'서울','부산광역시':'부산','대구광역시':'대구','인천광역시':'인천','대전광역시':'대전','울산광역시':'울산','세종특별자치시':'세종','경기도':'경기','강원특별자치도':'강원','충청북도':'충북','충청남도':'충남','전북특별자치도':'전북','경상북도':'경북','경상남도':'경남','제주특별자치도':'제주'}
def sido(cd,full):
    if full in SH:return SH[full]
    return '광주' if cd[:3] in('122','123') else '전남'
G=collections.defaultdict(list)
VK=set()
for f in glob.glob('auto/x/*.xml')+glob.glob('auto/xv/*.xml'):
    cd=f.split('/')[-1][:5];vl='/xv/' in f
    for it in re.findall(r'<item>(.*?)</item>',open(f).read(),re.S):
        g=lambda k:(re.search(f'<{k}>(.*?)</{k}>',it) or [None,''])[1].strip()
        if g('cdealDay'):continue
        try:
            if vl:VK.add((cd,g('umdNm'),g('jibun'),g('mhouseNm')))
            G[(cd,g('umdNm'),g('jibun'),g('mhouseNm') if vl else g('aptNm'))].append((float(g('excluUseAr')),int(g('dealAmount').replace(',','')),int(g('buildYear') or 0),int(g('floor') or 0),'%s.%02d.%02d'%(g('dealYear')[2:],int(g('dealMonth')),int(g('dealDay'))),g('dealingGbn')=='직거래'))
        except Exception:pass
cand=[];SZ={}
for k,v in G.items():
    b=collections.Counter(round(x[0]) for x in v if (33 if k in VK else 49)<=x[0]<=132)
    if not b:continue
    ar,n=b.most_common(1)[0]
    if n<2:continue
    def clean(L):
        # 직거래 가운데 중개거래 중간값보다 10% 넘게 싼 것은 가족 간 거래일 수 있어 뺀다
        m=sorted(x[1] for x in L if not x[5])
        if len(m)<2:return L
        md=m[len(m)//2];return [x for x in L if not(x[5] and x[1]<md*.9)]
    t=sorted(clean([x for x in v if abs(x[0]-ar)<=2]),key=lambda x:x[4])[-12:]
    if not t:continue
    sz=[]
    for a2,_ in b.most_common(6):
        if abs(a2-ar)<=2 or any(abs(a2-z[0])<=2 for z in sz):continue
        u=sorted(clean([x for x in v if abs(x[0]-a2)<=2]),key=lambda x:x[4])
        if u:sz.append([a2,u[-1][1],u[-1][4],u[-1][3],[[x[4],x[3],x[1]] for x in u[-6:]]])
    SZ[k]=sorted(sz)[:4]
    cand.append((k,ar,t))
print('단지',len(G),'후보',len(cand),flush=True)
OLD={}
for f in glob.glob('app/nat/[0-9]*.json'):
    for e in json.load(open(f)):OLD[e['id']]=e
print('재사용',len(OLD),flush=True)
def kk(u):
    if not K:return {}
    for t in range(3):
        try:return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'Authorization':'KakaoAK '+K}),timeout=15))
        except Exception:time.sleep(1+t)
    return {}
def one(c):
    (cd,umd,jb,nm),ar,t=c;full=C[cd]
    i0='n'+hashlib.md5('|'.join(c[0]).encode()).hexdigest()[:7]
    if i0 in OLD:
        o=dict(OLD[i0]);o.update(yr=t[-1][2],ar=ar,tr=[[x[4],x[3],x[1]] for x in t]);o.pop('sz',None)
        if SZ.get(c[0]):o['sz']=SZ[c[0]]
        sd=sido(cd,full[0])
        if sd=='광주':o['rg']='광주 '+full[1]+' '+umd.split(' ')[-1]
        return sd,o
    d=kk('https://dapi.kakao.com/v2/local/search/address.json?query='+urllib.parse.quote(f'{full[0]} {full[1]} {umd} {jb}')).get('documents') or []
    if not d:return None
    ll=[round(float(d[0]['y']),5),round(float(d[0]['x']),5)]
    sd=sido(cd,full[0]);sg=full[1].split(' ')
    rg=(sg[0].rstrip('시군') if sd in('경기','충남','충북','경남','경북','전남','전북','강원') and len(sg[0])>2 else sd)+(' '+sg[1] if len(sg)>1 else (' '+sg[0] if sd not in('경기','충남','충북','경남','경북','전남','전북','강원','세종') else ''))+' '+umd.split(' ')[-1]
    e=dict(id='n'+hashlib.md5('|'.join(c[0]).encode()).hexdigest()[:7],n=nm,rg=rg.strip(),ll=ll,yr=t[-1][2],ar=ar,tr=[[x[4],x[3],x[1]] for x in t],nat=1,sg=cd)
    s=kk(f'https://dapi.kakao.com/v2/local/search/category.json?category_group_code=SW8&x={ll[1]}&y={ll[0]}&radius=3000&sort=distance&size=1').get('documents') or []
    if s:
        n0=s[0]['place_name'].split(' ')[0];e['st']=n0[:-1] if n0.endswith('역') else n0;e['w']=round(int(s[0]['distance'])*1.3/67)
    if SZ.get(c[0]):e['sz']=SZ[c[0]]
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
for i,sd in enumerate(ORD):
    L=out.get(sd,[]);json.dump(L,open(f'app/nat/{i}.json','w'),ensure_ascii=False,separators=(',',':'))
    sgs=collections.defaultdict(lambda:[0,0,0,[]])
    for e in L:
        s=sgs[e['sg']];s[0]+=1;s[1]+=e['ll'][0];s[2]+=e['ll'][1];s[3].append(e['tr'][-1][2])
    idx[sd]={'f':i,'n':len(L),'sg':{k:[' '.join(C[k][1].split()),v[0],round(v[1]/v[0],3),round(v[2]/v[0],3),sorted(v[3])[len(v[3])//2]] for k,v in sgs.items()}}
json.dump({'upd':time.strftime('%y.%m.%d',time.gmtime(time.time()+32400)),'d':idx},open('app/nat/index.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:v['n'] for k,v in idx.items()},sum(os.path.getsize(f) for f in glob.glob('app/nat/*.json')))

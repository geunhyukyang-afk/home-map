"""Collect free official data for the app. Each source stands alone: when one fails, its last good file stays."""
import hashlib,http.cookiejar,json,os,re,sys,threading,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timedelta,timezone
from pathlib import Path
import tempfile
if __package__:from . import build,juso,kapt,ledger,life,near,office,prices,renew,spots,stations,walk,zones;from .places import Places
else:import build,juso,kapt,ledger,life,near,office,prices,renew,spots,stations,walk,zones;from places import Places

KST=timezone(timedelta(hours=9));OUT=Path('app/facts');PORTAL='https://www.data.go.kr'
FREE='이용허락범위 제한 없음'
MANAGED_RULE,FEES_RULE=3,2
COLUMNS=('법정동코드','시도명','시군구명','읍면동명','리명')
opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
opener.addheaders=[('User-Agent','Mozilla/5.0'),('Accept-Language','ko')]

def get(url,tries=3):
    for i in range(tries):
        try:
            with opener.open(url,timeout=60) as r:return r.read()
        except (OSError,ValueError) as e:
            if i==tries-1:raise RuntimeError(f'{urllib.parse.urlsplit(url).netloc} {type(e).__name__}') from None
            time.sleep(4*(i+1))

def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True);tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')));tmp.replace(path)

def newest(pk,terms=FREE):
    page=get(f'{PORTAL}/data/{pk}/fileData.do').decode('utf-8','replace')
    m=re.search(r"fn_fileDataDown\('%s', '(uddi:[^']+)'"%pk,page)
    if not m:raise RuntimeError('file link not found')
    if terms not in page:raise RuntimeError('license text changed, review before use')
    return m[1]

def download(pk,uddi,path=None):
    d=json.loads(get(f'{PORTAL}/tcs/dss/selectFileDataDownload.do?'+urllib.parse.urlencode(dict(publicDataPk=pk,publicDataDetailPk=uddi))))
    fid=d.get('atchFileId') or (d.get('fileDataRegistVO') or {}).get('atchFileId')
    if not fid:raise RuntimeError('file id not found')
    url=f'{PORTAL}/cmm/cmm/fileDownload.do?'+urllib.parse.urlencode(dict(atchFileId=fid,fileDetailSn=d.get('fileDetailSn') or 1))
    if path:
        with opener.open(url,timeout=120) as r,open(path,'wb') as f:
            size=int(r.headers.get('Content-Length') or 0)
            while part:=r.read(1<<20):f.write(part)
        if size and os.path.getsize(path)!=size:raise RuntimeError('cut off download')
        return path
    data=get(url)
    if data[:200].lstrip()[:1]==b'<':raise RuntimeError('page instead of file')
    return data

def versions(pk):
    """Published editions of one file, {'20261130': 'uddi:…'}, from the portal's own API description."""
    doc=json.loads(get(f'https://infuser.odcloud.kr/oas/docs?namespace={pk}/v1'));out={}
    for path,v in doc['paths'].items():
        m=re.search(r'_(20\d{6})$',v['get']['summary'].strip())
        if m:out[m[1]]=path.rsplit('/',1)[1]
    return out

def standard(pk):
    """Every row of a national standard table."""
    head=json.loads(get(f'{PORTAL}/download/columList.json?pk={pk}&ext=CSV'));t=head['tableVO'];total=int(head['totalCount']);rows=[]
    for page in range(1,total//10000+2):
        if len(rows)>=total:break
        q=urllib.parse.urlencode(dict(publicDataPk=pk,colNmList=t['colNmList'],totalCount=total,svcTableNm=t['svcTableNm'],perPage=10000,page=page),doseq=True)
        rows+=json.loads(get(f'{PORTAL}/download/standard.json?{q}'))
    if len(rows)!=total:raise ValueError('incomplete table')
    return rows

def stores():
    """The licence list of large stores. Its site answers only when asked from its own page."""
    page='https://file.localdata.go.kr/file/large_scale_retail_stores/info'
    for url in (page,page.replace('/file/large','/file/download/large')):
        with opener.open(urllib.request.Request(url,headers={'Referer':page,'Accept':'text/html,*/*'}),timeout=60) as r:data=r.read()
    if '사업장명'.encode('cp949') not in data[:2000]:raise RuntimeError('page instead of file')
    return data

KINDER='https://e-childschoolinfo.moe.go.kr'
def kinder_terms():
    """Disclosure terms of the kindergarten site, newest first: '20262' is the second of 2026. Its download page carries the free-use mark."""
    page=get(KINDER+'/openData.do').decode('utf-8','replace')
    if 'new_img_opentype01' not in page:raise RuntimeError('license mark changed, review before use')
    terms=sorted(set(re.findall(r'<option[^>]*value="(20\d\d[12])"',page)),reverse=True)
    if not terms:raise RuntimeError('disclosure terms not found')
    return terms
def kinder_table(term):
    """The general list of every kindergarten in one term, or None when that term has no such list yet."""
    listed=json.loads(get(f'{KINDER}/gongsi/{term}/findGongsiList.do'));code=next((v for k,v in listed.items() if k.replace(' ','')=='일반현황'),None)
    if not code:return None
    q=urllib.parse.urlencode(dict(combineSidoName='전체 시/도',combineSidoCode='99',timingListCode=term,gongsiListCode=code,ExcelCsv='3'))
    return json.loads(get(f'{KINDER}/download/getTotalOpenData.do?{q}').decode('utf-8-sig'))

def replace(folder,groups):
    """Writes one file per group and removes the files of groups that are gone."""
    for c,t in groups.items():write(OUT/folder/f'{c}.json',t)
    for f in (OUT/folder).glob('*.json'):
        if f.stem not in groups:f.unlink()

SPARSE=('ledger','renew','office','fees','managed')
def listed():
    """Districts that have a file, for each folder that leaves some districts out, so the app asks only for files that exist."""
    return {k:sorted(f.stem for f in (OUT/k).glob('*.json')) for k in SPARSE if (OUT/k).is_dir()}

def shrunk(old,new):
    if old and new<old*.95:raise ValueError(f'{old} -> {new}, too large a drop')

class Run:
    def __init__(self):
        try:self.index=json.loads((OUT/'index.json').read_text())
        except (OSError,ValueError):self.index={}
        self.now=datetime.now(KST);self.day=self.now.strftime('%Y-%m-%d');self.places=None;self.failed=[]
    def due(self,name,days):
        last=self.index.get(name,{}).get('checked')
        return not last or (self.now.date()-datetime.strptime(last,'%Y-%m-%d').date()).days>=days
    def done(self,name,**info):
        self.index[name]=dict(info,checked=self.day);write(OUT/'index.json',self.index)
    def step(self,name,job):
        try:print(name,job() or '그대로',flush=True)
        except Exception as e:
            self.failed.append(name);print(f'::warning::{name} 마지막 자료 유지: {type(e).__name__} {str(e)[:160]}',flush=True)

    def areas(self):
        """Changes when districts are merged, split or renamed, so files sorted by district are made again."""
        return hashlib.sha256(json.dumps(sorted(self.places.names.items()),ensure_ascii=False).encode()).hexdigest()[:12]
    def same(self,name,uddi):
        old=self.index.get(name,{})
        return old.get('edition')==uddi and old.get('areas')==self.areas()
    def population(self):
        pk='15099158';saved=Path('auto/facts/places.json')
        # The last known district codes still place everything else when the portal does not answer.
        if saved.exists():self.places=Places([dict(zip(COLUMNS,r)) for r in json.loads(saved.read_text())])
        eds=versions(pk);last=max(eds);old=self.index.get('population',{})
        if self.places and old.get('asOf')==last:return
        rows=build.table(download(pk,eds[last]))
        self.places=Places(rows)
        write(saved,[[r[k].strip() for k in COLUMNS] for r in rows])
        year=str(int(last[:4])-1)+last[4:]
        now,total,_=build.population(rows,self.places)
        before,was,lost=build.population(build.table(download(pk,eds[year])),self.places) if year in eds else ({},None,0)
        names=self.places.names
        write(OUT/'population.json',{c:[' '.join(names[c]).strip(),n,before.get(c)] for c,n in sorted(now.items())})
        self.done('population',asOf=last,before=year if before else None,total=total,totalBefore=was,unplacedBefore=lost,districts=len(now),
            source='행정안전부 지역별(법정동) 성별 연령별 주민등록 인구수',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do')
        return f'{last} {len(now)}곳 {total:,}명, 1년 전 자리 못 찾은 인구 {lost}명'
    def homes(self):
        pk='15106861';uddi=newest(pk);old=self.index.get('homes',{})
        if self.same('homes',uddi):return
        rows=build.table(download(pk,uddi));out,kinds,lost=build.homes(rows,self.places)
        shrunk(old.get('total'),sum(kinds.values()))
        for c,t in out.items():write(OUT/'homes'/f'{c}.json',t)
        for f in (OUT/'homes').glob('*.json'):
            if f.stem not in out:f.unlink()
        day={v:k for k,v in versions(pk).items()}.get(uddi)
        self.done('homes',edition=uddi,areas=self.areas(),asOf=day,total=sum(kinds.values()),kinds=kinds,left=lost,districts=len(out),
            source='한국부동산원 공동주택 단지 식별정보 기본정보',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do')
        return f'{day} {kinds} 제외 {lost} 시군구 {len(out)}'
    def prices(self):
        pk='3073746';uddi=newest(pk);old=self.index.get('prices',{});homes=self.index.get('homes',{}).get('edition')
        if self.same('prices',uddi) and old.get('homes')==homes and old.get('rule')==prices.RULE:return
        table={f.stem:json.loads(f.read_text()) for f in (OUT/'homes').glob('*.json')}
        if not table:raise RuntimeError('complex list missing')
        with tempfile.TemporaryDirectory() as d:
            groups,base,stats=prices.reduce(prices.read(download(pk,uddi,d+'/p.zip')),self.places)
        out,matched,missed=prices.attach(groups,table)
        for line in prices.explain(groups,table,out):print('  공시가격을 못 이은 까닭 ·',line,flush=True)
        if matched<stats['rows']*.9:raise ValueError(f'only {matched} of {stats["rows"]} homes matched')
        shrunk(old.get('homesPriced'),matched)
        for c,t in out.items():write(OUT/'prices'/f'{c}.json',t)
        for f in (OUT/'prices').glob('*.json'):
            if f.stem not in out:f.unlink()
        self.done('prices',edition=uddi,areas=self.areas(),homes=homes,rule=prices.RULE,asOf=base[:4]+'-'+base[4:]+'-01',homesPriced=matched,unmatched=missed,complexes=sum(map(len,out.values())),
            source='국토교통부 주택 공시가격 정보',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do',note='세금과 보증 참고용 공시가격. 시세가 아님')
        return f'{base} 연결 {matched:,}호 연결 못 함 {missed:,}호 {stats}'
    def floors(self):
        pk='15106866';uddi=newest(pk);homes=self.index.get('homes',{}).get('edition')
        if self.same('floors',uddi) and self.index['floors'].get('homes')==homes:return
        table={f.stem:json.loads(f.read_text()) for f in (OUT/'homes').glob('*.json')}
        if not table:raise RuntimeError('complex list missing')
        out,stats=build.floors(build.table(download(pk,uddi)),table);total=sum(map(len,out.values()))
        listed=self.index['homes']['total']
        if total<listed*.8:raise ValueError(f'only {total} of {listed} complexes have floors {stats}')
        shrunk(self.index.get('floors',{}).get('total'),total)
        for c,t in out.items():write(OUT/'floors'/f'{c}.json',t)
        for f in (OUT/'floors').glob('*.json'):
            if f.stem not in out:f.unlink()
        day={v:k for k,v in versions(pk).items()}.get(uddi)
        self.done('floors',edition=uddi,areas=self.areas(),homes=homes,asOf=day,total=total,stats=stats,
            source='한국부동산원 공동주택 단지 식별정보 동정보',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do')
        return f'{day} {total}/{listed} {stats}'
    def spots(self):
        pk='15083033';uddi=newest(pk);homes=self.index.get('homes',{}).get('edition');old=self.index.get('spots',{})
        if self.same('spots',uddi) and old.get('homes')==homes and old.get('offi') and not self.due('spots',30):return
        table={f.stem:json.loads(f.read_text()) for f in (OUT/'homes').glob('*.json')}
        if not table:raise RuntimeError('complex list missing')
        trades=[e for f in Path('app/nat').glob('*.json') if re.fullmatch(r'(u|uv|v|o)?\d+',f.stem) for e in json.loads(f.read_text())]
        offi=sum(e.get('rr') is not None for e in trades)
        with tempfile.TemporaryDirectory() as d:lots,streets,rows,month=spots.read(download(pk,uddi,d+'/s.zip'))
        towns=spots.codes(table);want=spots.wanted(table,trades,towns);found=spots.place(want,lots,streets)
        # Positions the app already had are only used to measure the error, never copied.
        off={1:[],2:[]}
        for e in trades:
            k=towns.get((e['sg'],e.get('um') or e['rg'].split()[-1])),e.get('jb')
            if e.get('ll') and not e.get('spot') and k in found:off[found[k][2]].append(spots.metres(found[k],e['ll']))
        error={}
        for kind,v in off.items():
            v.sort()
            # The app now takes its positions from here; the few it kept are the disputed ones and would skew this.
            if len(v)<2000:continue
            error[kind]=[round(v[int(len(v)*q)]) for q in (.5,.9,.99)]
            if error[kind][0]>150 or error[kind][2]>700:raise ValueError(f'positions are off by {error}')
        shrunk(old.get('total'),len(found));out={}
        for (code,jibun),p in found.items():out.setdefault(code[:5],{}).setdefault(code,{})[jibun]=p
        for c,t in out.items():write(OUT/'spots'/f'{c}.json',{k:dict(sorted(v.items())) for k,v in sorted(t.items())})
        for f in (OUT/'spots').glob('*.json'):
            if f.stem not in out:f.unlink()
        same=sum(p[2]==1 for p in found.values())
        self.done('spots',edition=uddi,areas=self.areas(),homes=homes,asOf=month,offi=offi,wanted=len(want),total=len(found),same=same,near=len(found)-same,
            error=error or old.get('error'),source='소상공인시장진흥공단 상가(상권)정보',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do',
            note='같은 지번이나 건물에 있는 상가의 위치, 없으면 이웃 번호로 어림한 위치. error는 이미 알던 위치와의 거리(m) 중간, 90%, 99%')
        self.step('역 위치',lambda:self.stations(lots,streets))
        return f'{len(found)}/{len(want)}곳, 같은 지번 {same}, 오차 {error}, 상가 {rows}'
    def official(self):
        """나라 주소 자료로 남은 단지의 자리를 찾는다. 열쇠 두 개가 저장소에 있어야 켜진다."""
        a,b=os.getenv('JUSO_KEY'),os.getenv('JUSO_XY_KEY')
        if not a or not b:return
        path=OUT/'juso.json';have=json.loads(path.read_text()) if path.exists() else {}
        entries=[e for f in Path('app/nat').glob('*.json') if re.fullmatch(r'(u|uv|v|o)?\d+',f.stem) for e in json.loads(f.read_text())]
        if not juso.left(entries):return
        try:n=juso.gather(entries,have,a,b)
        finally:write(path,have)
        found=sum(bool(p) for t in have.values() for ls in t.values() for p in ls.values());total=sum(len(ls) for t in have.values() for ls in t.values())
        self.done('juso',asOf=self.day,total=found,asked=total,source='행정안전부 실시간 주소정보와 좌표정보 조회(검색API)',license=FREE,url=f'{PORTAL}/data/15056663/openapi.do')
        return f'이번 {n}, 찾은 곳 {found}/{total}'
    def stations(self,lots,streets):
        lines={}
        for pk,line in stations.LINES.items():lines[line]=[(r['역명'],float(r['위도']),float(r['경도'])) for r in build.table(download(pk,newest(pk)))]
        pk='15013205'
        if FREE not in get(f'{PORTAL}/data/{pk}/standard.do').decode('utf-8','replace'):raise RuntimeError('license text changed, review before use')
        rows=standard(pk);out,left=stations.merge(lines,rows,self.places,lots,streets)
        shrunk(self.index.get('stations',{}).get('total'),len(out));write(OUT/'stations.json',out)
        self.done('stations',asOf=self.day,total=len(out),lines=sorted({l for s in out for l in s[1]}),left=left,
            source='국가철도공단 노선별 역위치, 전국도시철도역사정보표준데이터',license=FREE,url=f'{PORTAL}/data/{pk}/standard.do',
            note='서해선, 김포골드라인, 신림선, 대경선, 수도권 광역급행철도는 자료가 없어 빠져 있음. 그 둘레에서는 가장 가까운 역이 아닐 수 있음')
        return f'{len(out)}곳, 주소와 달라 뺀 역 {left}'
    def zones(self):
        pk='15159265';points={}
        for f in Path('app/nat').glob('*.json'):
            if not re.fullmatch(r'v?\d+',f.stem):continue
            for e in json.loads(f.read_text()):points[e['id']]=e['ll'],e['sg']
        old=self.index.get('zones',{});count=len(points)
        if old.get('points')==count and not self.due('zones',30):return
        uddi=newest(pk)
        with tempfile.TemporaryDirectory() as d:
            found,base,total=zones.assign({k:v[0] for k,v in points.items()},download(pk,uddi,d+'/z.zip'),zones.central_belt())
        if len(found)<count*.9:raise ValueError(f'only {len(found)} of {count} complexes in a zone')
        out={}
        for k,z in found.items():out.setdefault(points[k][1],{})[k]=z
        for c,t in out.items():write(OUT/'zones'/f'{c}.json',dict(sorted(t.items())))
        for f in (OUT/'zones').glob('*.json'):
            if f.stem not in out:f.unlink()
        self.done('zones',edition=uddi,asOf=base,points=count,placed=len(found),zones=total,
            source='한국교육시설안전원 초등학교통학구역',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do',note='실제 배정은 교육지원청 확인 필요')
        return f'{base} {len(found)}/{count}곳, 구역 {total}'
    def supply(self):
        pk='15111714';uddi=newest(pk)
        if self.same('supply',uddi):return
        rows,lost=build.supply(build.table(download(pk,uddi)),self.places)
        day={v:k for k,v in versions(pk).items()}.get(uddi)
        write(OUT/'supply.json',rows)
        self.done('supply',edition=uddi,areas=self.areas(),asOf=day,total=len(rows),units=sum(r[3] for r in rows),unplaced=lost,note='30세대 이상 공동주택 추정치. 기준일 뒤 바뀐 일정은 담기지 않음',
            source='한국부동산원 주택공급정보 입주예정물량정보',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do')
        return f'{day} {len(rows)}곳 지역 못 찾음 {lost}'
    def schools(self):
        if not self.due('schools',7):return
        pk='15021148';rows=standard(pk)
        if len({r['SCHOOL_ID'] for r in rows})!=len(rows):raise ValueError('incomplete school list')
        total=len(rows)
        out,levels,skipped=build.schools(rows);shrunk(self.index.get('schools',{}).get('total'),len(out))
        write(OUT/'schools.json',out)
        self.done('schools',asOf=max(r['REFERENCE_DATE'] for r in rows),total=len(out),levels=levels,skipped=skipped,
            source='전국초중등학교위치표준데이터(한국교육시설안전원)',license='무료 공개. 자료 화면에 이용허락범위 문구가 없어 확인 못 함',url=f'{PORTAL}/data/{pk}/standard.do')
        return f'{levels} 위치 없음 {skipped}'
    def unsold(self):
        if not self.due('unsold',5):return
        first=(self.now.replace(day=1)-timedelta(days=120)).strftime('%Y%m')
        doc=json.loads(get(f'https://stat.molit.go.kr/portal/stat/data.do?formId=2082&styleNum=128&apprYn=Y&startDate={first}&endDate={self.now:%Y%m}'))
        month,before,rows=build.unsold(doc['data'],self.places)
        write(OUT/'unsold.json',rows)
        self.done('unsold',asOf=month,before=before,total=sum(r[2] for r in rows),
            source='국토교통부 통계누리(국토교통부, 미분양주택현황보고)',license='상업적 이용 가능, 출처 표시',url='https://stat.molit.go.kr/portal/cate/statView.do?hRsId=32&hFormId=2082')
        return f'{month} {len(rows)}곳 {sum(r[2] for r in rows):,}호'

    def renewal(self):
        """Stages of reconstruction zones. They have neither a position nor a code, so only complexes named without doubt get one."""
        pk,mine='15160169','15155703';eds=versions(pk);day=max(eds);homes=self.index.get('homes',{}).get('edition');old=self.index.get('renew',{})
        if self.same('renew',day) and old.get('homes')==homes and old.get('rule')==renew.RULE and not self.due('renew',7):return
        uddi=newest(pk);country=renew.national(download(pk,uddi));page=get(f'{PORTAL}/data/{mine}/standard.do').decode('utf-8','replace')
        # The page names the portal's general terms of use only. A narrower license would show up as a sign.
        if re.search('변경금지|상업적',page):raise RuntimeError('license text changed, review before use')
        city=renew.local(standard(mine));table={f.stem:json.loads(f.read_text()) for f in (OUT/'homes').glob('*.json')}
        day=f'{day[:4]}-{day[4:6]}-{day[6:]}';out,hit,lost=renew.build(country,day,city,self.places,table)
        # FACTS_TELL=1 writes every zone to the run log, to work on the matching away from the portal.
        if os.getenv('FACTS_TELL'):
            for r in [('전국',*r) for r in country]+[('지자체',*r) for r in city]:print('  정비구역 ·',json.dumps(r,ensure_ascii=False),flush=True)
        if not table or len(country)<1000:raise ValueError('zones or complexes missing')
        shrunk(old.get('matched'),hit);replace('renew',out)
        self.done('renew',edition=day.replace('-',''),areas=self.areas(),homes=homes,rule=renew.RULE,asOf=day,total=len(country)+len(city),matched=hit,lost=sorted(set(lost)),
            source='국토교통부 전국 도시정비사업 통합, 전국정비사업현황표준데이터',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do',
            note='지역과 이름이 모두 맞는 단지만 이음. 없는 단지가 정비사업 구역 밖이라는 뜻이 아님')
        return f'{day} {len(country)}+{len(city)}구역 중 단지를 찾은 곳 {hit}'
    def managed(self):
        """What the management offices publish, from the weekly workbook of K-apt."""
        site=kapt.Site();seq,day,home=kapt.look(site,kapt.BASIC)
        # `rule` rises when what is kept from the workbook changes, so the same week's file is read again.
        if self.same('managed',day) and self.index['managed'].get('rule')==MANAGED_RULE:return
        with tempfile.TemporaryDirectory() as d:out=[kapt.complex(r,self.places) for r in kapt.rows(kapt.download(site,kapt.BASIC,seq,home,d+'/b.xlsx'),'시도')]
        if len({r['k'] for r in out})!=len(out):raise ValueError('complex listed twice')
        shrunk(self.index.get('managed',{}).get('total'),len(out));lost=sum(not r['b'] for r in out)
        if lost>len(out)*.02:raise ValueError(f'{lost} complexes without a district')
        groups={}
        for r in out:groups.setdefault(r['b'][:5] or 'none',[]).append(r)
        replace('managed',{c:sorted(rs,key=lambda r:r['k']) for c,rs in groups.items()})
        self.done('managed',edition=day,rule=MANAGED_RULE,areas=self.areas(),asOf=day,total=len(out),tel=sum('tel' in r for r in out),unplaced=lost,
            source='국토교통부 공동주택 단지 기본 정보(K-apt)',license=FREE,url=f'{PORTAL}/data/15073271/fileData.do',note='관리사무소가 적은 값')
        from collections import Counter
        return f"{day} {len(out)}곳 지역 못 찾음 {lost}, 분양 형태 {dict(Counter(r.get('form') for r in out))}"
    def fees(self):
        site=kapt.Site();seq,day,home=kapt.look(site,kapt.FEES);old=self.index.get('fees',{})
        # The amounts change once a month, so the large workbook is not read every week.
        if old.get('rule')==FEES_RULE and (old.get('edition')==day or not self.due('fees',14) and old.get('areas')==self.areas()):return
        offices=[(f.stem,r) for f in sorted((OUT/'managed').glob('*.json')) for r in json.loads(f.read_text())];where={r['k']:f for f,r in offices}
        table={f.stem:json.loads(f.read_text()) for f in (OUT/'homes').glob('*.json')};listed={}
        # The register's count of homes for the same building, to check the count the office typed.
        for _,r in offices:
            x=kapt.same(r,[x for x in table.get(r['b'][:5],{}).get(r['b'],('',()))[1] if x[0]==r['l']])
            if x:listed[r['k']]=x[4]
        with tempfile.TemporaryDirectory() as d:
            found=kapt.fees(kapt.rows(kapt.download(site,kapt.FEES,seq,home,d+'/f.xlsx'),'시도'),{r['k']:r['hh'] for _,r in offices if r.get('hh')},listed)
        told=sum(1 for v in found.values() if v);shrunk(old.get('total'),told);groups={}
        for k,v in sorted(found.items()):groups.setdefault(where[k],{})[k]=v
        replace('fees',groups);fixed=sum(1 for v in found.values() if v and len(v)>7 and v[7]);mixed=sum(1 for v in found.values() if v and len(v)>8)
        self.done('fees',edition=day,rule=FEES_RULE,areas=self.areas(),asOf=day,total=told,fixed=fixed,mixed=mixed,doubted=len(found)-told,
            source='국토교통부 공동주택 단지 관리비 정보(K-apt)',license=FREE,url=f'{PORTAL}/data/3039714/fileData.do',note='단지 전체 관리비를 세대수로 나눈 값')
        return f'{day} {told}곳, 세대수를 바로잡은 곳 {fixed}, 요금을 낸 집이 세대수보다 많은 곳 {mixed}, 세대수가 맞지 않아 셈하지 않은 곳 {len(found)-told}'
    def around(self):
        shop,bus,care=newest('15083033'),newest('15067528'),newest('15051059','kogl.or.kr');edition='/'.join(u[-12:] for u in (shop,bus,care));old=self.index.get('near',{})
        if self.same('near',edition) and old.get('count',{}).get('a') and old.get('rule')==near.RULE and old.get('life')==life.RULE and not self.due('near',30):return
        if FREE not in get(f'{PORTAL}/data/15045013/fileData.do').decode('utf-8','replace'):raise RuntimeError('license text changed, review before use')
        with tempfile.TemporaryDirectory() as d:
            path=download('15083033',shop,d+'/s.zip');tastes,kinds=life.taste(path);items=near.shops(path)+near.clinics(download('15051059',care,d+'/h.zip'))
        items+=near.buses(download('15067528',bus))+near.parks(standard('15012890'))+near.stores(raw:=stores())
        lots=[(f.stem,p[0],p[1]) for f in (OUT/'spots').glob('*.json') for t in json.loads(f.read_text()).values() for p in t.values()]
        good,left=near.placed(items,lots,self.places);large=[i for i in good if len(i[0])>1];tiles,count=near.squares([i for i in good if len(i[0])==1]);far=near.big(large)
        for k in 'hdtopcmbkas':shrunk(old.get('count',{}).get(k),count[k])
        # Only on the run that first applies a new rule are the stores it leaves out counted back in.
        shrunk(old.get('large'),len(far)+(near.shut(raw) if old.get('rule')!=near.RULE else 0))
        replace('near',dict(tiles,big=far))
        if any(len(kinds[k])<1 for k in 'fcnb'):raise ValueError(f'shop classes changed {kinds}')
        lived=life.rows(tastes,good,walk.regions(Path('app'),walk.EVERY));homes=sum(map(len,lived.values()));shrunk(old.get('homes'),homes);replace('life',lived)
        print('생활',homes,{k:dict(v.most_common(12)) for k,v in kinds.items()},life.spread(lived))
        self.done('near',edition=edition,life=life.RULE,homes=homes,areas=self.areas(),rule=near.RULE,asOf=self.day,count=dict(count),large=len(far),left=dict(left),
            source='건강보험심사평가원 병의원 및 약국 현황, 소상공인시장진흥공단 상가(상권)정보, 국토교통부 버스정류장 위치정보, 전국도시공원정보표준데이터, 행정안전부 대규모점포',
            license='이용허락범위 제한 없음, 병의원과 공원은 공공누리 제1유형(출처 표시)',url=f'{PORTAL}/data/15051059/fileData.do')
        return f'{dict(count)} 큰 곳 {len(far)} 뺀 곳 {dict(left)}'
    def kinder(self):
        """Kindergartens of the newest disclosure term that is filled in. A term that has just opened lists only a part of them."""
        old=self.index.get('kinder',{})
        if not self.due('kinder',7):return
        floor=max(1000,int(old.get('listed',0)*.95))
        for term in kinder_terms()[:2]:
            table=kinder_table(term)
            if table and len(table.get('body') or ())>=floor:break
        else:raise ValueError('kindergarten list too short')
        items,empty=near.kinders(table)
        lots=[(f.stem,p[0],p[1]) for f in (OUT/'spots').glob('*.json') for t in json.loads(f.read_text()).values() for p in t.values()]
        good,left=near.close(items,lots,self.places)
        rows=sorted({(n,round(a,5),round(b,5),p) for _,n,a,b,p,_ in good});shrunk(old.get('total'),len(rows))
        write(OUT/'kinder.json',[[n,a,b]+([1] if p else []) for n,a,b,p in rows])
        self.done('kinder',edition=term,asOf=f'{term[:4]}년 {term[4]}차 공시',listed=len(table['body']),total=len(rows),public=sum(r[3] for r in rows),left=empty+left,
            source='교육부 유치원알리미 공시자료(일반 현황)',license='공공누리 제1유형(출처 표시)',url=KINDER+'/openData.do',note='원아가 없거나 위치가 주소와 다른 곳은 뺌')
        return f'{term} {len(rows)}곳, 국공립 {sum(r[3] for r in rows)}곳, 뺀 곳 {empty+left}'
    def office(self,budget,seconds):
        """Homepage and walking times the offices wrote. New complexes first (the largest first), then the ones asked longest ago, a share each run."""
        key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
        if not key:raise RuntimeError('key missing')
        listed=[(f.stem,r) for f in sorted((OUT/'managed').glob('*.json')) for r in json.loads(f.read_text())]
        where={r['k']:f for f,r in listed};sizes={r['k']:r.get('hh') or 0 for _,r in listed}
        if not where:raise RuntimeError('no complexes yet')
        have={k:v for f in (OUT/'office').glob('*.json') for k,v in json.loads(f.read_text()).items() if k in where}
        month=self.now.strftime('%y%m');year=f'{self.now.year-1:04d}'[2:]+f'{self.now.month:02d}';old=self.index.get('office',{})
        work=office.queue(sizes,have,year)[:budget]
        # A complex asked before pest control was read keeps its homepage and is asked only for the rest.
        known={k:(v[1] if len(v)>1 else '') for k,v in have.items() if len(v)<office.FULL}
        got,why=office.gather(office.caller(key),work,month,seconds,known=known);have.update(got)
        hosts=office.common(have.values(),old.get('fronts',()));groups={}
        for k,v in sorted(have.items()):groups.setdefault(where[k],{})[k]=office.published(v,hosts)
        if got or not (OUT/'office').exists():replace('office',groups)
        rows=[r for g in groups.values() for r in g.values()];n=lambda i:sum(1 for r in rows if len(r)>i and r[i])
        self.done('office',asOf=self.day if got else old.get('asOf',self.day),listed=len(where),total=len(have),web=n(1),bus=n(2),rail=n(3),pest=n(6),fronts=hosts,
            source='국토교통부 공동주택 단지 기본 정보(K-apt)',license=FREE,url=f'{PORTAL}/data/15058453/openapi.do',note='관리사무소가 적은 값. 단지마다 따로 물어 여러 날에 걸쳐 채움')
        return f'이번 {len(got)}/{len(work)} 누적 {len(have)}/{len(where)}, 홈페이지 {n(1)}, 버스 {n(2)}, 지하철 {n(3)}, 소독 {n(6)}, 못 받은 까닭 {why}'
    def ledger(self,budget,seconds):
        """Register facts for the homes without a management office. A day allows a limited number of calls, so the first round takes days."""
        key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
        if not key:raise RuntimeError('key missing')
        end=time.monotonic()+seconds;stop=threading.Event();why=[];used=[0];bad=[0];lock=threading.Lock()
        def call(town,page,**lot):
            q=urllib.parse.urlencode(dict(lot,sigunguCd=town[:5],bjdongCd=town[5:],numOfRows=100,pageNo=page,serviceKey=key,_type='json'))
            for i in range(8):
                with lock:used[0]+=1
                if stop.is_set() or used[0]>budget or time.monotonic()>end:raise TimeoutError('out of turn')
                try:
                    with urllib.request.urlopen('https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo?'+q,timeout=15) as r:doc=json.loads(r.read())['response']
                    if doc['header']['resultCode']!='00':raise ValueError(doc['header']['resultCode'])
                    items=doc['body'].get('items');rows=items.get('item') or [] if isinstance(items,dict) else []
                    bad[0]=0;return int(doc['body']['totalCount']),rows if isinstance(rows,list) else [rows]
                except urllib.error.HTTPError as e:
                    text=e.read(600).decode('utf-8','replace')
                    if e.code in (401,403,429) or 'LIMITED' in text:stop.set();why.append(f'HTTP {e.code}');raise RuntimeError('refused') from None
                except (OSError,ValueError,KeyError,TypeError):pass
                with lock:bad[0]+=1
                # The register itself is down. The next turn asks again.
                if bad[0]>=60:
                    if not stop.is_set():stop.set();why.append('대장 서버가 답하지 않음')
                    raise RuntimeError('down')
                time.sleep(.5+i)
            raise RuntimeError('no answer')
        table={f.stem:json.loads(f.read_text()) for f in (OUT/'homes').glob('*.json')}
        if not table:raise RuntimeError('complex list missing')
        towns=spots.codes(table)
        # An office that answers for only a part of the lot's complex is not used on the screen, so the register is asked there too.
        office={(r['b'],r['l']) for f in (OUT/'managed').glob('*.json') for r in json.loads(f.read_text())
            if kapt.whole(r,[x for x in table.get(r['b'][:5],{}).get(r['b'],('',()))[1] if x[0]==r['l']])}
        have={f.stem:json.loads(f.read_text()) for f in (OUT/'ledger').glob('*.json')};want={}
        # Lots where the complex's parking was added up once for every building are asked again, before anything else.
        again={t:{l for l,v in ls.items() if v and ledger.repeated(v)} for ts in have.values() for t,ls in ts.items()}
        for f in Path('app/nat').glob('*.json'):
            if not re.fullmatch(r'(u|uv|v|o)?\d+',f.stem):continue
            for e in json.loads(f.read_text()):
                code=towns.get((e['sg'],e.get('um') or e['rg'].split()[-1]));l=e.get('jb')
                # An office on the same lot answers only for the apartments there.
                if code and l and ledger.ask(l) and ((code,l) not in office or f.stem.lstrip('u')[0] in 'vo'):want.setdefault(code,set()).add(l)
        again={t:ls&want.get(t,set()) for t,ls in again.items() if ls&want.get(t,set())}
        total=sum(map(len,want.values()));todo={c:v-set(have.get(c[:5],{}).get(c,{}))|again.get(c,set()) for c,v in want.items()};todo={c:v for c,v in todo.items() if v}
        def one(town):
            try:
                got=ledger.gather(town,todo[town],call)
                # Nothing at all in a town means the register still files it under another district code.
                if len(got)>2 and not any(got.values()):raise ValueError('empty town')
                return town,got
            except Exception as e:why.append(type(e).__name__);return town,None
        done=0
        # Towns with the most homes first: one call reads a hundred buildings there.
        with ThreadPoolExecutor(8) as pool:
            for town,got in pool.map(one,sorted(todo,key=lambda c:(c not in again,-len(todo[c]),c))):
                if got is None:continue
                done+=len(got);have.setdefault(town[:5],{}).setdefault(town,{}).update({l:ledger.summary(rows) or 0 for l,rows in got.items()})
        keep={c:{t:dict(sorted((l,v) for l,v in ls.items() if l in want.get(t,()))) for t,ls in sorted(ts.items()) if want.get(t)} for c,ts in have.items()}
        keep={c:ts for c,ts in keep.items() if ts};replace('ledger',keep)
        known=sum(len(ls) for ts in keep.values() for ls in ts.values());facts=sum(v!=0 for ts in keep.values() for ls in ts.values() for v in ls.values())
        mended=sum(not (v and ledger.repeated(v)) for t,ls in again.items() for l in ls if (v:=have[t[:5]][t].get(l)) is not None)
        self.done('ledger',asOf=self.day,wanted=total,asked=known,total=facts,source='국토교통부 건축물대장 표제부(건축HUB)',license=FREE,url=f'{PORTAL}/data/15134735/openapi.do')
        from collections import Counter
        return f'이번 {done} 누적 {known}/{total}, 대장에서 찾음 {facts}, 주차 대수를 바로잡은 곳 {mended}, 부른 횟수 {used[0]}, 못 받은 까닭 {dict(Counter(why))}'

def main():
    r=Run();r.step('인구',r.population)
    if not r.places:
        # Without today's district codes nothing else can be placed safely.
        raise SystemExit('지역 코드 기준 자료를 받지 못해 이번 차례를 건너뜁니다.')
    # FACTS_ONLY=공시가격,층수 does only those steps, to try one source without spending the day's calls on the others.
    only=set(filter(None,os.getenv('FACTS_ONLY','').split(',')))
    for n,j in (('단지',r.homes),('입주 예정',r.supply),('학교',r.schools),('미분양',r.unsold),('공시가격',r.prices),('층수',r.floors),('단지 위치',r.spots),('나라 주소 좌표',r.official),('초등 통학구역',r.zones),('정비사업',r.renewal),('단지 관리 정보',r.managed),('관리비',r.fees),('둘레 시설',r.around),('유치원',r.kinder),
        ('건축물대장',lambda:r.ledger(int(os.getenv('LEDGER_BUDGET','1600')),int(os.getenv('LEDGER_SECONDS','1500')))),
        ('관리사무소 홈페이지와 걷는 시간',lambda:r.office(int(os.getenv('OFFICE_BUDGET','700')),int(os.getenv('OFFICE_SECONDS','1200'))))):
        if not only or n in only:r.step(n,j)
    write(OUT/'files.json',listed())
    if r.failed:print('못 받은 자료',r.failed)
if __name__=='__main__':main()

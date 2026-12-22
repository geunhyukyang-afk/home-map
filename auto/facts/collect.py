"""Collect free official data for the app. Each source stands alone: when one fails, its last good file stays."""
import http.cookiejar,json,os,re,sys,threading,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timedelta,timezone
from pathlib import Path
if __package__:from . import build;from .places import Places
else:import build;from places import Places

KST=timezone(timedelta(hours=9));OUT=Path('app/facts');PORTAL='https://www.data.go.kr'
FREE='이용허락범위 제한 없음'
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

def newest(pk):
    page=get(f'{PORTAL}/data/{pk}/fileData.do').decode('utf-8','replace')
    m=re.search(r"fn_fileDataDown\('%s', '(uddi:[^']+)'"%pk,page)
    if not m:raise RuntimeError('file link not found')
    if FREE not in page:raise RuntimeError('license text changed, review before use')
    return m[1]

def download(pk,uddi):
    d=json.loads(get(f'{PORTAL}/tcs/dss/selectFileDataDownload.do?'+urllib.parse.urlencode(dict(publicDataPk=pk,publicDataDetailPk=uddi))))
    fid=d.get('atchFileId') or (d.get('fileDataRegistVO') or {}).get('atchFileId')
    if not fid:raise RuntimeError('file id not found')
    data=get(f'{PORTAL}/cmm/cmm/fileDownload.do?'+urllib.parse.urlencode(dict(atchFileId=fid,fileDetailSn=d.get('fileDetailSn') or 1)))
    if data[:200].lstrip()[:1]==b'<':raise RuntimeError('page instead of file')
    return data

def versions(pk):
    """Published editions of one file, {'20261130': 'uddi:…'}, from the portal's own API description."""
    doc=json.loads(get(f'https://infuser.odcloud.kr/oas/docs?namespace={pk}/v1'));out={}
    for path,v in doc['paths'].items():
        m=re.search(r'_(20\d{6})$',v['get']['summary'].strip())
        if m:out[m[1]]=path.rsplit('/',1)[1]
    return out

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

    def population(self):
        pk='15099158';eds=versions(pk);last=max(eds);old=self.index.get('population',{})
        rows=build.table(download(pk,eds[last]));self.places=Places(rows)
        if old.get('asOf')==last:return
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
        if old.get('edition')==uddi:return
        rows=build.table(download(pk,uddi));out,kinds,lost=build.homes(rows,self.places)
        shrunk(old.get('total'),sum(kinds.values()))
        for c,t in out.items():write(OUT/'homes'/f'{c}.json',t)
        for f in (OUT/'homes').glob('*.json'):
            if f.stem not in out:f.unlink()
        day={v:k for k,v in versions(pk).items()}.get(uddi)
        self.done('homes',edition=uddi,asOf=day,total=sum(kinds.values()),kinds=kinds,left=lost,districts=len(out),
            source='한국부동산원 공동주택 단지 식별정보 기본정보',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do')
        return f'{day} {kinds} 제외 {lost} 시군구 {len(out)}'
    def supply(self):
        pk='15111714';uddi=newest(pk);old=self.index.get('supply',{})
        if old.get('edition')==uddi:return
        rows,lost=build.supply(build.table(download(pk,uddi)),self.places)
        day={v:k for k,v in versions(pk).items()}.get(uddi)
        write(OUT/'supply.json',rows)
        self.done('supply',edition=uddi,asOf=day,total=len(rows),units=sum(r[3] for r in rows),unplaced=lost,note='30세대 이상 공동주택 추정치. 기준일 뒤 바뀐 일정은 담기지 않음',
            source='한국부동산원 주택공급정보 입주예정물량정보',license=FREE,url=f'{PORTAL}/data/{pk}/fileData.do')
        return f'{day} {len(rows)}곳 지역 못 찾음 {lost}'
    def schools(self):
        if not self.due('schools',7):return
        pk='15021148';head=json.loads(get(f'{PORTAL}/download/columList.json?pk={pk}&ext=CSV'));t=head['tableVO'];total=int(head['totalCount']);rows=[]
        for page in range(1,total//10000+2):
            if len(rows)>=total:break
            q=urllib.parse.urlencode(dict(publicDataPk=pk,colNmList=t['colNmList'],totalCount=total,svcTableNm=t['svcTableNm'],perPage=10000,page=page),doseq=True)
            rows+=json.loads(get(f'{PORTAL}/download/standard.json?{q}'))
        if len(rows)!=total or len({r['SCHOOL_ID'] for r in rows})!=total:raise ValueError('incomplete school list')
        out,levels,skipped=build.schools(rows);shrunk(self.index.get('schools',{}).get('total'),len(out))
        write(OUT/'schools.json',out)
        self.done('schools',asOf=max(r['REFERENCE_DATE'] for r in rows),total=len(out),levels=levels,skipped=skipped,
            source='전국초중등학교위치표준데이터(한국교육시설안전원)',license='표준데이터 화면에 이용허락범위 문구를 확인하지 못함',url=f'{PORTAL}/data/{pk}/standard.do')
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

    def managed(self,budget,seconds):
        """Parking, heating and household facts per complex. Two calls each, so the country takes several days."""
        key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
        if not key:raise RuntimeError('key missing')
        end=time.monotonic()+seconds;stop=threading.Event();why=[]
        def api(path,**p):
            url='https://apis.data.go.kr/1613000/'+path+'?'+urllib.parse.urlencode(dict(p,serviceKey=key))
            for i in range(4):
                try:
                    with urllib.request.urlopen(url,timeout=25) as r:doc=json.loads(r.read())['response']
                    if doc['header']['resultCode']!='00':raise ValueError(doc['header']['resultCode'])
                    return doc['body']
                except urllib.error.HTTPError as e:
                    text=e.read(600).decode('utf-8','replace')
                    if e.code in (401,403,429) or 'LIMITED' in text:
                        stop.set();why.append(f'HTTP {e.code}'+(' 호출 한도' if 'LIMITED' in text or e.code==429 else ''));raise RuntimeError('refused') from None
                except (OSError,ValueError,KeyError,TypeError):pass
                time.sleep(1+2*i)
            raise RuntimeError('no answer')
        names=[];page=1
        while True:
            b=api('AptListService4/getTotalAptList4',pageNo=page,numOfRows=1000);names+=b['items'];page+=1
            if len(names)>=b['totalCount']:break
            if not b['items']:raise ValueError('short list')
        if len({n['kaptCode'] for n in names})!=b['totalCount']:raise ValueError('list count')
        have={}
        for f in (OUT/'managed').glob('*.json'):
            for r in json.loads(f.read_text()):have[r['k']]=r
        shrunk(self.index.get('managed',{}).get('listed'),len(names))
        listed={n['kaptCode'] for n in names};have={k:v for k,v in have.items() if k in listed}
        # Complexes the app already shows come first: a stopped run then still helps what people look at.
        todo=sorted((n for n in names if n['kaptCode'] not in have),key=lambda n:n['kaptCode'][::-1])
        old=sorted((n for n in names if n['kaptCode'] in have and have[n['kaptCode']]['at']<(self.now-timedelta(days=90)).strftime('%Y%m%d')),key=lambda n:have[n['kaptCode']]['at'])
        def one(n):
            if stop.is_set() or time.monotonic()>end:return None
            try:
                k=n['kaptCode']
                row=build.managed(n,api('AptBasisInfoServiceV6/getAphusBassInfoV6',kaptCode=k)['item'],api('AptBasisInfoServiceV6/getAphusDtlInfoV6',kaptCode=k)['item'],self.places)
                return dict(row,at=self.now.strftime('%Y%m%d'))
            except Exception as e:
                why.append(type(e).__name__ if str(e)!='refused' else 'refused');return None
        work=(todo+old)[:budget]
        with ThreadPoolExecutor(6) as pool:got=[r for r in pool.map(one,work) if r]
        for r in got:have[r['k']]=r
        groups={}
        for r in have.values():groups.setdefault(r['b'][:5] or 'none',[]).append(r)
        for c,rs in groups.items():write(OUT/'managed'/f'{c}.json',sorted(rs,key=lambda r:r['k']))
        for f in (OUT/'managed').glob('*.json'):
            if f.stem not in groups:f.unlink()
        self.done('managed',asOf=self.day,listed=len(names),total=len(have),left=len(names)-len(have),
            source='국토교통부 공동주택 단지 목록, 기본 정보(K-apt)',license=FREE,url=f'{PORTAL}/data/15058453/openapi.do',note='관리사무소가 적은 값')
        from collections import Counter
        return f'이번 {len(got)}/{len(work)} 누적 {len(have)}/{len(names)} 못 받은 까닭 {dict(Counter(why))}'

def main():
    r=Run();r.step('인구',r.population)
    if not r.places:
        # Without today's district codes nothing else can be placed safely.
        raise SystemExit('지역 코드 기준 자료를 받지 못해 이번 차례를 건너뜁니다.')
    for n,j in (('단지',r.homes),('입주 예정',r.supply),('학교',r.schools),('미분양',r.unsold)):r.step(n,j)
    r.step('단지 관리 정보',lambda:r.managed(int(os.getenv('MANAGED_BUDGET','4500')),int(os.getenv('MANAGED_SECONDS','1500'))))
    if r.failed:print('못 받은 자료',r.failed)
if __name__=='__main__':main()

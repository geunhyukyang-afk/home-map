"""Collects apartment sales of past years and publishes one small file per district and year.

Past months hardly change, so each finished file is written once, except last year's until March. A district-year is published only
when all of its months arrived in full. Every row is a reported sale: nothing is averaged or guessed.
The hourly collection comes first, so this stops at once when the provider reports its call limit.

app/hist/{year}/{district}.json  {"동|지번|단지": {"전용면적": [[월일, 층, 만원, 1이면 직거래], ...]}}
app/hist/index.json              {"years": {"2025": [district, ...]}, "at": "26.12.23"}
"""
import collections,json,os,threading,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
if __package__:
    from .paging import collect,complete,parse,validate_trades,ProviderError
    from .fetch import KST,URL
else:
    from paging import collect,complete,parse,validate_trades,ProviderError
    from fetch import KST,URL

OUT=Path('app/hist');FIRST=2021;REFRESH=6*86400

def source(code,year,month):
    """The hourly collection's own copy when it has one, else this script's."""
    name=f'{code}-{year}{month:02}.xml'
    near=Path('auto/x')/name
    return near if complete(near) else Path('auto/h/x')/name

def last_month(year,now):
    return now.month if year==now.year else 12

def rows_of(path):
    _,n,items=parse(path.read_bytes())
    if n!=len(items):raise ValueError('missing page')
    for it in items:
        def g(k):return (it.findtext(k) or '').strip()
        if g('cdealDay') or g('cdealType'):continue
        try:validate_trades(path,[it])
        except ValueError:continue
        row=[int(g('dealMonth'))*100+int(g('dealDay')),int(g('floor') or 0),int(g('dealAmount').replace(',',''))]
        if g('dealingGbn')=='직거래':row.append(1)
        yield '|'.join((g('umdNm'),g('jibun'),g('aptNm'))),f"{float(g('excluUseAr')):g}",row

def table(paths):
    out=collections.defaultdict(lambda:collections.defaultdict(list))
    for p in paths:
        for home,area,row in rows_of(p):out[home][area].append(row)
    return {h:{a:sorted(L) for a,L in sorted(areas.items(),key=lambda x:float(x[0]))} for h,areas in sorted(out.items())}

def plan(codes,now,done):
    """Newest year first, whole districts at a time, so each run finishes files that people can use."""
    for year in range(now.year-1,FIRST-1,-1):
        for code in sorted(codes):
            if code in done.get(str(year),[]):continue
            for month in range(12,0,-1):
                if not complete(source(code,year,month)):yield Path('auto/h/x')/f'{code}-{year}{month:02}.xml'

def fetch(work,request,seconds):
    stop=threading.Event();end=time.monotonic()+seconds;why=[]
    def one(p):
        if stop.is_set() or time.monotonic()>end:return 'pending'
        p.parent.mkdir(parents=True,exist_ok=True)
        for attempt in range(2):
            try:collect(lambda page:request(p,page),p);return 'ok'
            except ProviderError as error:why.append(str(error));stop.set();return 'stopped'
            except Exception:
                if attempt:return 'failed'
                time.sleep(1)
    with ThreadPoolExecutor(4) as pool:counts=collections.Counter(pool.map(one,work))
    return counts,why

def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))

def publish(codes,now,done,stamp):
    made=0;fresh=now.timestamp()-stamp<REFRESH
    for year in range(now.year,FIRST-1,-1):
        # Sales are reported up to 30 days late, so last year's files stay open until the end of March.
        have=set(done.get(str(year),[]));this=year==now.year or year==now.year-1 and now.month<4
        if this and have and fresh:continue
        for code in sorted(codes):
            if code in have and not this:continue
            paths=[source(code,year,m) for m in range(1,last_month(year,now)+1)]
            if not all(complete(p) for p in paths):continue
            write(OUT/str(year)/f'{code}.json',table(paths));have.add(code);made+=1
        if have:done[str(year)]=sorted(have)
        if this and len(have)==len(codes):stamp=now.timestamp()
    return made,stamp

def main():
    now=datetime.now(KST);codes=json.load(open('auto/codes.json'))
    try:index=json.loads((OUT/'index.json').read_text())
    except (OSError,ValueError):index={}
    done=index.get('years',{});stamp=index.get('stamp',0)
    key=os.getenv('TRADE_KEY','').strip() or os.getenv('DATA_GO_KR_KEY','').strip()
    if not key:raise SystemExit('DATA_GO_KR_KEY missing')
    def request(p,page):
        code,month=p.stem.split('-')
        q=urllib.parse.urlencode(dict(serviceKey=urllib.parse.unquote(key),LAWD_CD=code,DEAL_YMD=month,numOfRows=1000,pageNo=page))
        try:
            with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+URL['x']+'?'+q,timeout=20) as r:body=r.read().decode('utf-8-sig')
        except urllib.error.HTTPError as e:
            if e.code in (401,403,429):raise ProviderError(f'중단 {e.code}') from None
            raise
        if 'LIMITED_NUMBER_OF_SERVICE_REQUESTS' in body:raise ProviderError('호출 한도')
        return body
    todo=list(plan(codes,now,done));work=todo[:int(os.getenv('HIST_BUDGET','700'))]
    counts,why=fetch(work,request,1200)
    made,stamp=publish(codes,now,done,stamp)
    index=dict(years=done,stamp=stamp,at=now.strftime('%y.%m.%d'))
    if made:write(OUT/'index.json',index)
    print('남은 달',len(todo)-counts['ok'],'이번',dict(counts),*why[:1],'게시한 파일',made,{y:len(v) for y,v in done.items()},flush=True)

def refresh_grade():
    """한국 시각 하루에 한 번(새벽 첫 실행) 가보니 S~E 엄격 등급·한줄 평 요약을 다시 계산한다.
    결과는 app/hist/grade-summary.json · grade-reactions.json — 이 일이 끝나면 워크플로우가 app/hist 폴더를 그대로 올린다."""
    import subprocess
    from datetime import datetime,timedelta,timezone
    day=datetime.now(timezone(timedelta(hours=9))).date().isoformat()
    try:same=json.loads(Path('app/hist/grade-summary.json').read_text()).get('day')==day
    except (OSError,ValueError,AttributeError):same=False
    if same:return
    try:subprocess.run(['node','auto/grade.js'],check=False,timeout=900,env={**os.environ,'GRADE_FETCH_MAX':os.getenv('GRADE_FETCH_MAX','150')})
    except (OSError,subprocess.SubprocessError) as e:print('::warning::등급 갱신을 건너뜀:',type(e).__name__,e)

if __name__=='__main__':
    main()
    refresh_grade()

"""Run from repository root. Only a complete rolling window can be published; a few regions may lag by under a day."""
import urllib.error,os,json,time,threading,urllib.request,urllib.parse,collections
from datetime import datetime,timezone,timedelta
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
if __package__:from .paging import collect,complete,ProviderError
else:from paging import collect,complete,ProviderError
KST=timezone(timedelta(hours=9))
URL={'x':'RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade','xv':'RTMSDataSvcRHTrade2/getRTMSDataSvcRHTrade2'}
def expected(now,codes):
    # Fourteen months, so a sale can be set beside one from about a year earlier.
    for k in range(14):
        year,month=divmod(now.year*12+now.month-1-k,12)
        for kind in (('x','xv') if k<6 else ('x',)):
            for code in sorted(codes):
                yield Path(f'auto/{kind}/{code}-{year}{month+1:02}.xml')
def run(now,codes,request,budget=2000,seconds=1500):
    deadline=time.monotonic()+seconds
    Path('auto/window.json').unlink(missing_ok=True)
    wanted=list(expected(now,codes))
    # Freeze the outstanding work for a batch. A new hour must not
    # reinsert the same regions ahead of pending villa or historic rows.
    checkpoint=Path('auto/x/pending.json')
    checkpoint.parent.mkdir(parents=True,exist_ok=True)
    month=now.strftime('%Y%m')
    try:
        prior=json.loads(checkpoint.read_text())
        outstanding=set(prior['files']) if prior['month']==month else set()
    except (OSError,ValueError,KeyError,TypeError):
        outstanding=set()
    missing=[]; refresh=[]
    for p in wanted:
        if not complete(p):
            missing.append(p)
            continue
        if outstanding:
            if str(p) in outstanding:refresh.append(p)
            continue
        last=datetime.fromtimestamp(p.stat().st_mtime,KST)
        if p.parent.name=='x' and p.stem.endswith(month):
            if last.strftime('%Y%m%d%H')!=now.strftime('%Y%m%d%H'):refresh.append(p)
        elif last.date()<now.date() and (now.date()-datetime.strptime(p.stem[-6:],'%Y%m').date()).days<=92:
            refresh.append(p)
    # This month's sales come first, so the newest contracts are not published after last month's leftovers.
    work=missing+sorted(refresh,key=lambda p:(not p.stem.endswith(month),p.stat().st_mtime))
    def save(todo):
        tmp=checkpoint.with_suffix('.tmp')
        tmp.write_text(json.dumps(dict(month=month,files=list(map(str,todo)))))
        tmp.replace(checkpoint)
    save(work)
    stop=threading.Event()
    reasons=collections.Counter()
    def worker(p):
        if stop.is_set() or time.monotonic()>deadline:return 'pending'
        p.parent.mkdir(exist_ok=True,parents=True)
        for attempt in range(2):
            try:
                def page_data(page):
                    if stop.is_set() or time.monotonic()>=deadline:raise TimeoutError
                    return request(p,page)
                collect(page_data,p)
                return 'ok'
            except TimeoutError:
                return 'pending'
            except ProviderError as error:
                stop.set();return str(error)
            except RuntimeError:
                stop.set();return 'limit'
            except Exception as error:
                if attempt:
                    # Type and HTTP status only: the request address holds the key.
                    reasons[type(error).__name__+(f' {error.code}' if isinstance(error,urllib.error.HTTPError) else '')]+=1
                    return 'failed'
                time.sleep(1)
    queue=work[:budget]
    with ThreadPoolExecutor(5) as pool:
        results=dict(zip(queue,pool.map(worker,queue)))
    # Dropped connections come in bursts. One slower second pass saves waiting for the next hourly run.
    again=[p for p in queue if results[p]=='failed']
    if again and not stop.is_set():
        reasons.clear();time.sleep(min(20,seconds/50))
        with ThreadPoolExecutor(2) as pool:
            results.update(zip(again,pool.map(worker,again)))
    counts=collections.Counter(results.values())
    pending=[p for p in work if results.get(p)!='ok']
    save(pending)
    left=len(pending)
    for kind,label in [('x','아파트 매매'),('xv','연립·다세대 매매')]:
        statuses=collections.Counter(v for p,v in results.items() if p.parent.name==kind)
        print(label,dict(statuses),'남음',sum(p.parent.name==kind for p in pending),flush=True)
    print(f'대상 {len(wanted)}, 필수 미수신 {len(missing)}, 갱신 대기 {len(refresh)}, 이번 처리 {dict(counts)}, 남음 {left}',flush=True)
    if reasons:print('일시 실패, 다음 차례에 다시 받음',dict(reasons),flush=True)
    # A few timeouts are normal and stay pending. Refused access, a call limit or many failures stop the run.
    if set(counts)-{'ok','pending','failed'} or counts['failed']>max(20,len(queue)//10):raise RuntimeError('API failure; incomplete batch cached, publication stopped')
    # A dropped connection for one region must not hold back the whole country. Everything received is
    # published when each leftover still has a complete copy from the last 24 hours; it stays queued.
    ready=not left or left<=20 and all(complete(p) and now.timestamp()-p.stat().st_mtime<86400 for p in pending)
    if left and ready:print(f'{left}곳은 하루 안에 받은 자료로 게시하고 다음 차례에 다시 받음',flush=True)
    if ready:
        Path('auto/window.json').write_text(json.dumps([str(p) for p in wanted]))
    return ready
if __name__=='__main__':
    key=os.getenv('DATA_GO_KR_KEY','').strip()
    if not key and not all(os.getenv(k,'').strip() for k in ['TRADE_KEY','VILLA_KEY']):raise SystemExit('DATA_GO_KR_KEY missing')
    def request(p,page):
        cd,ym=p.stem.split('-')
        selected=os.getenv('TRADE_KEY' if p.parent.name=='x' else 'VILLA_KEY','').strip() or key
        params=urllib.parse.urlencode(dict(serviceKey=urllib.parse.unquote(selected),LAWD_CD=cd,DEAL_YMD=ym,numOfRows=1000,pageNo=page))
        try:
            with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+URL[p.parent.name]+'?'+params,timeout=20) as resp:
                body=resp.read().decode('utf-8-sig')
        except urllib.error.HTTPError as e:
            if e.code in (401,403):raise ProviderError('접근 거부 · 인증키와 승인 상태 확인') from None
            if e.code==429:raise ProviderError('호출 한도 확인') from None
            raise
        if 'LIMITED_NUMBER_OF_SERVICE_REQUESTS' in body:raise ProviderError('호출 한도 확인')
        return body
    ready=run(datetime.now(KST),json.load(open('auto/codes.json')),request)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        todo=json.loads(Path('auto/x/pending.json').read_text())['files']
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as log:
            for group,title in [('x','아파트 매매'),('xv','연립·다세대 매매')]:
                print('- '+title+' 남은 구간 '+str(sum(Path(f).parent.name==group for f in todo)),file=log)
    if os.getenv('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'],'a') as h:print('ready='+str(ready).lower(),file=h)
    elif not ready:raise SystemExit('Batch saved. Resume before build.')

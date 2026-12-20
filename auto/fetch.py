"""Run from repository root. Only a complete rolling window can be published."""
import urllib.error,os,json,time,threading,urllib.request,urllib.parse,collections
from datetime import datetime,timezone,timedelta
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
if __package__:from .paging import collect,complete
else:from paging import collect,complete
KST=timezone(timedelta(hours=9))
URL={'x':'RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade','xv':'RTMSDataSvcRHTrade2/getRTMSDataSvcRHTrade2'}
def expected(now,codes):
    for k in range(12):
        year,month=divmod(now.year*12+now.month-1-k,12)
        for kind in (('x','xv') if k<6 else ('x',)):
            for code in sorted(codes):
                yield Path(f'auto/{kind}/{code}-{year}{month+1:02}.xml')
def run(now,codes,request,budget=400,seconds=1200):
    deadline=time.monotonic()+seconds
    Path('auto/window.json').unlink(missing_ok=True)
    wanted=list(expected(now,codes))
    missing=[]; refresh=[]
    for p in wanted:
        if not complete(p):missing.append(p);continue
        last=datetime.fromtimestamp(p.stat().st_mtime,KST)
        if p.parent.name=='x' and p.stem.endswith(now.strftime('%Y%m')):
            if last.strftime('%Y%m%d%H')!=now.strftime('%Y%m%d%H'):refresh.append(p)
        elif last.date()<now.date() and (now.date()-datetime.strptime(p.stem[-6:],'%Y%m').date()).days<=92:
            refresh.append(p)
    stop=threading.Event()
    def worker(p):
        if stop.is_set() or time.monotonic()>deadline:return 'pending'
        p.parent.mkdir(exist_ok=True,parents=True)
        for attempt in range(2):
            try:
                collect(lambda page:request(p,page),p)
                return 'ok'
            except RuntimeError:
                stop.set();return 'limit'
            except Exception:
                if attempt: return 'failed'
                time.sleep(1)
    queue=(missing+sorted(refresh,key=lambda p:p.stat().st_mtime))[:budget]
    with ThreadPoolExecutor(5) as pool:counts=collections.Counter(pool.map(worker,queue))
    left=len(missing)+len(refresh)-counts['ok']
    print(f'대상 {len(wanted)}, 필수 미수신 {len(missing)}, 갱신 대기 {len(refresh)}, 이번 처리 {dict(counts)}, 남음 {left}',flush=True)
    if counts['limit'] or counts['failed']:raise RuntimeError('API failure; incomplete batch cached, publication stopped')
    if not left:
        Path('auto/window.json').write_text(json.dumps([str(p) for p in wanted]))
    return not left
if __name__=='__main__':
    key=os.environ['DATA_GO_KR_KEY'].strip()
    if not key:raise SystemExit('DATA_GO_KR_KEY missing')
    def request(p,page):
        cd,ym=p.stem.split('-')
        params=urllib.parse.urlencode(dict(serviceKey=urllib.parse.unquote(key),LAWD_CD=cd,DEAL_YMD=ym,numOfRows=1000,pageNo=page))
        try:
            with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+URL[p.parent.name]+'?'+params,timeout=20) as resp:
                body=resp.read().decode('utf-8-sig')
        except urllib.error.HTTPError as e:
            if e.code in (401,403,429):raise RuntimeError('key or quota') from None
            raise
        if 'LIMITED' in body:raise RuntimeError('quota')
        return body
    ready=run(datetime.now(KST),json.load(open('auto/codes.json')),request)
    if os.getenv('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'],'a') as h:print('ready='+str(ready).lower(),file=h)
    elif not ready:raise SystemExit('Batch saved. Resume before build.')

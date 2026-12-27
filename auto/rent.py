"""전세와 월세 신고 자료를 시군구마다 모아 app/rent 에 둔다. 저장소 뿌리에서 실행한다.

매매 수집과 따로 돈다. 한 시군구의 여섯 달을 모두 받았을 때만 그 시군구 파일을 바꾼다.
월세가 섞인 계약은 전세와 견줄 수 없어 m으로 시작하는 파일에 따로 담는다. 갱신 계약은 새 계약과 값이 달라 표시를 남긴다.
"""
import collections,html,json,os,threading,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
from xml.sax.saxutils import escape
if __package__:
    from .identity import identify
    from .lease import unsold
    from .paging import ProviderError,parse
    from .renthot import publish as hot
else:
    from identity import identify
    from lease import unsold
    from paging import ProviderError,parse
    from renthot import publish as hot

KST=timezone(timedelta(hours=9))
URL={'r':'RTMSDataSvcAptRent/getRTMSDataSvcAptRent','rv':'RTMSDataSvcRHRent/getRTMSDataSvcRHRent','ro':'RTMSDataSvcOffiRent/getRTMSDataSvcOffiRent'}
NAME={'r':'aptNm','rv':'mhouseNm','ro':'offiNm'}
# 받은 자료를 두는 자리. 월세를 함께 담으면서 모양이 바뀌어 옛 자리와 나눴다.
RAW={'r':'r2','rv':'rv2','ro':'ro2'}
HEAD={'r':'','rv':'v','ro':'o'}
KEYS={'r':'RENT_KEY','rv':'VILLA_RENT_KEY','ro':'OFFICE_RENT_KEY'}
MONTHS,KEEP,PAGE=6,5,1000

def months(now):
    out=[]
    for k in range(MONTHS):
        y,m=divmod(now.year*12+now.month-1-k,12)
        out.append(f'{y}{m+1:02}')
    return out

def rows(items,code,month,kind):
    """[동, 지번, 이름, 면적, 계약일, 층, 보증금, 갱신, 월세, 지은 해] 로 바꾼다. 읽을 수 없는 줄 수를 함께 돌려준다."""
    # 이름 없이 신고된 건물은 빌라의 이름 없는 건물처럼 (지번)으로 부른다. 화면에는 '동 지번'으로 나온다.
    out=[];bad=0;why=collections.Counter()
    for it in items:
        def g(k):return escape((it.findtext(k) or '').strip())
        if g('sggCd')!=code:raise ValueError('district mismatch')
        try:
            when=date(int(g('dealYear')),int(g('dealMonth')),int(g('dealDay')))
            deposit=int(g('deposit').replace(',',''));monthly=int(g('monthlyRent').replace(',','') or 0)
            area=float(g('excluUseAr'));floor=int(g('floor') or 0);name=g(NAME[kind]) or (f"({g('jibun')})" if g('jibun') else '')
            if when.strftime('%Y%m')!=month or not name or not g('umdNm') or not 0<area<2000 or deposit<0 or monthly<0:raise ValueError
        except ValueError:
            # 어느 칸 때문인지만 센다. 신고 내용은 기록에 남기지 않는다.
            why.update([k for k in ('dealDay','deposit','monthlyRent','excluUseAr','floor',NAME[kind],'umdNm') if not g(k)] or ['값']);bad+=1;continue
        if not monthly and not deposit:continue
        built=g('buildYear');built=int(built) if built.isdigit() else 0
        out.append([g('umdNm'),g('jibun'),name,area,when.strftime('%y.%m.%d'),floor,deposit,int(g('contractType')=='갱신'),monthly,built])
    if bad>max(5,len(items)//50):raise ValueError(f'too many malformed rows {bad}/{len(items)} '+', '.join(f'{k} {n}' for k,n in why.most_common()))
    return out

def collect(request,code,month,kind):
    root,total,items=parse(request(code,month,kind,1));page=1
    while len(items)<total:
        page+=1
        again,count,more=parse(request(code,month,kind,page))
        if count!=total or not more or again.findtext('.//pageNo','')!=str(page):raise ValueError('paging')
        items=items+more
    if len(items)!=total:raise ValueError('incomplete')
    return rows(items,code,month,kind)

def due(path,month,now):
    if not path.exists():return True
    age=now.timestamp()-path.stat().st_mtime
    # 신고는 계약 뒤 30일까지 늦게 들어오므로 최근 석 달은 날마다 다시 받는다.
    return month in months(now)[:3] and age>20*3600

def run(now,codes,request,budget=1500,seconds=1500,base=Path('auto')):
    todo=[(kind,code,month) for kind in URL for code in sorted(codes) for month in months(now) if due(base/RAW[kind]/f'{code}-{month}.json',month,now)]
    todo.sort(key=lambda t:(base/RAW[t[0]]/f'{t[1]}-{t[2]}.json').exists())
    end=time.monotonic()+seconds;refused={};count=collections.Counter();reached=[];missed=[];failed=[]
    def lost():
        # 한 번도 닿지 못한 채 열 번 어긋나면 이 기계에서는 연결이 안 되는 것이므로 기다리지 않는다.
        return not reached and len(missed)>=10
    def one(task):
        kind,code,month=task
        if kind in refused or time.monotonic()>end or lost():return 'later'
        for attempt in range(2):
            try:
                got=collect(request,code,month,kind)
                path=base/RAW[kind]/f'{code}-{month}.json';path.parent.mkdir(parents=True,exist_ok=True)
                tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(got,ensure_ascii=False,separators=(',',':')));tmp.replace(path)
                reached.append(1)
                return 'ok'
            except ProviderError as error:
                refused[kind]=str(error);return 'refused'
            except Exception as error:
                if attempt:
                    if isinstance(error,OSError):missed.append(1)
                    # 주소에 열쇠가 들어 있어 우리가 적은 까닭만 남긴다.
                    failed.append(f'{kind} {code} {month} '+(str(error) if type(error) in (ValueError,RuntimeError) else type(error).__name__))
                    return type(error).__name__
                time.sleep(1)
    with ThreadPoolExecutor(5) as pool:
        for result in pool.map(one,todo[:budget]):count[result]+=1
    if lost():refused['net']='자료 서버에 연결 안 됨'
    for line in failed[:20]:print('받지 못함',line)
    return dict(count),refused,len(todo)-count['ok']

def pack(rows,w=3):
    """날짜, 층, 값, 종류가 같은 줄은 건수로 묶고, 최근 것이 모두 갱신이면 마지막 새 계약도 남긴다. w는 갱신 표시 앞의 칸 수."""
    same=collections.Counter(tuple(r) for r in rows);order=sorted(same);keep=order[-KEEP:]
    fresh=[r for r in order if len(r)<=w]
    if fresh and fresh[-1] not in keep:keep=[fresh[-1]]+keep[1:]
    return [list(r)+([] if same[r]<2 else [0]*(w+1-len(r))+[same[r]]) for r in keep]

def publish(now,codes,prior,base=Path('auto'),out=Path('app/rent')):
    out.mkdir(parents=True,exist_ok=True);done=collections.Counter();window=months(now)
    for kind in URL:
        for code in codes:
            files=[base/RAW[kind]/f'{code}-{m}.json' for m in window]
            target=out/f"{HEAD[kind]}{code}.json"
            if all(f.exists() for f in files):
                whole,monthly=[collections.defaultdict(lambda:collections.defaultdict(list)) for _ in '12'];names={};lot={}
                for f in files:
                    for umd,jb,name,area,day,floor,deposit,renew,month,built in json.loads(f.read_text()):
                        ref=identify((code,umd,jb,name),kind!='r',prior)[1][:16]
                        names[ref]=[html.unescape(umd),html.unescape(name)]+([built] if built else []);lot[ref]=html.unescape(jb)
                        (monthly if month else whole)[ref][area].append([day,floor,deposit]+([month] if month else [])+([1] if renew else []))
                upd=datetime.fromtimestamp(min(f.stat().st_mtime for f in files[:2]),KST).strftime('%y.%m.%d')
                head={'upd':upd,'from':window[-1][2:4]+'.'+window[-1][4:]}
                def save(path,homes,w,more={}):
                    data={k:[[area,pack(v,w)] for area,v in sorted(sizes.items())] for k,sizes in sorted(homes.items())}
                    path.write_text(json.dumps({**head,**more,'d':data},ensure_ascii=False,separators=(',',':')))
                save(target,whole,3);save(target.with_name('m'+target.name),monthly,4,{'n':dict(sorted(names.items())),**(unsold(code,names,now.year,lot) if kind=='r' else {})})
            if target.exists():done[kind]+=1
    (out/'index.json').write_text(json.dumps({'apt':done['r'],'villa':done['rv'],'office':done['ro'],'of':len(codes)}))
    return dict(done)

if __name__=='__main__':
    shared=os.getenv('DATA_GO_KR_KEY','').strip()
    if not shared and not any(os.getenv(k,'').strip() for k in KEYS.values()):raise SystemExit('DATA_GO_KR_KEY missing')
    def request(code,month,kind,page):
        key=os.getenv(KEYS[kind],'').strip() or shared
        if not key:raise ProviderError('열쇠 없음')
        query=urllib.parse.urlencode(dict(serviceKey=urllib.parse.unquote(key),LAWD_CD=code,DEAL_YMD=month,numOfRows=PAGE,pageNo=page))
        try:
            with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+URL[kind]+'?'+query,timeout=20) as res:return res.read()
        except urllib.error.HTTPError as error:
            # 주소에 열쇠가 들어 있으므로 오류를 그대로 내보내지 않는다.
            if error.code in (401,403):raise ProviderError('접근 거부 · 활용신청 확인') from None
            if error.code==429:raise ProviderError('호출 한도') from None
            raise RuntimeError('HTTP '+str(error.code)) from None
    now=datetime.now(KST);codes=json.load(open('auto/codes.json'))
    count,refused,left=run(now,codes,request)
    done=publish(now,codes,{})
    # 전세와 월세 첫 화면 목록. 이것이 어긋나도 방금 받은 시군구 자료는 그대로 올린다.
    try:hot(now.date())
    except Exception as error:refused['hot']=f'첫 화면 목록 못 만듦 {type(error).__name__}'
    lines=[f'전월세 자료 이번 처리 {count}, 남음 {left}, 올린 시군구 {done}']+[f"{NAME.get(k,'연결')} {v}" for k,v in refused.items()]
    print('\n'.join(lines))
    if os.getenv('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'],'a') as f:print('lost='+str(int('net' in refused)),file=f)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:print('\n'.join('- '+x for x in lines),file=f)

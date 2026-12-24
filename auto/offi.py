"""오피스텔 매매 신고 자료를 받아 app/nat/o*.json 과 offi.json 에 둔다. 저장소 뿌리에서 실행한다.

공공데이터포털 "국토교통부_오피스텔 매매 실거래가 자료"(15126464)를 쓴다. 아파트와 빌라 수집과는 따로 돌아,
활용신청이 승인되기 전이거나 받다가 멈춰도 다른 자료에 영향이 없다. 그때는 앞서 올린 자료를 그대로 둔다.
"""
import collections,json,os,re,threading,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
from xml.sax.saxutils import escape
if __package__:
    from .areas import by_area,trade
    from .identity import identify
    from .paging import ProviderError,collect,complete,parse
    from .region import ORD,label,sido
else:
    from areas import by_area,trade
    from identity import identify
    from paging import ProviderError,collect,complete,parse
    from region import ORD,label,sido

KST=timezone(timedelta(hours=9))
SERVICE='RTMSDataSvcOffiTrade/getRTMSDataSvcOffiTrade'
MONTHS=6
RAW=Path('auto/xo');OUT=Path('app/nat')

def months(now):
    return [f'{y}{m+1:02}' for y,m in (divmod(now.year*12+now.month-1-k,12) for k in range(MONTHS))]

def window(now,codes,raw):
    return [raw/f'{code}-{month}.xml' for month in months(now) for code in sorted(codes)]

def due(path,now):
    """이번 달은 세 시간마다, 앞의 두 달은 날마다 다시 받는다. 신고는 계약 뒤 30일까지 들어온다."""
    age=now.timestamp()-path.stat().st_mtime;recent=months(now)
    return age>3*3600 if path.stem[-6:]==recent[0] else path.stem[-6:] in recent[:3] and age>20*3600

def fetch(now,codes,request,raw=RAW,seconds=480):
    """(거부된 이유 또는 '', 못 받은 파일들). 처음 한 곳을 먼저 물어 거부되면 나머지는 부르지 않는다."""
    raw.mkdir(parents=True,exist_ok=True)
    files=window(now,codes,raw)
    lacking=[p for p in files if not complete(p)]
    todo=lacking+sorted((p for p in files if p not in set(lacking) and due(p,now)),key=lambda p:p.stat().st_mtime)
    end=time.monotonic()+seconds;stop=threading.Event();refused=[];why=collections.Counter()
    def one(path):
        for attempt in range(2):
            if stop.is_set() or time.monotonic()>end:return False
            try:collect(lambda page:request(*path.stem.split('-'),page),path);return True
            except ProviderError as error:stop.set();refused.append(str(error));return False
            except Exception as error:
                # 주소에 열쇠가 들어 있어 종류만 남긴다.
                if attempt:why[type(error).__name__]+=1
                else:time.sleep(1)
        return False
    got=[one(p) for p in todo[:1]]
    if not stop.is_set():
        with ThreadPoolExecutor(5) as pool:got+=pool.map(one,todo[1:])
    left=[p for p,ok in zip(todo,got) if not ok] if len(got)==len(todo) else todo
    print(f'오피스텔 매매 · 대상 {len(files)}, 받음 {sum(got)}, 남음 {len(left)}',dict(why),flush=True)
    return (refused or [''])[0],left

def sales(path):
    """신고 한 줄을 (동, 지번, 이름), (면적, 만원, 지은 해, 층, 계약일, 직거래, 등기 완료)로 바꾼다. 취소된 거래는 뺀다."""
    code,month=path.stem.split('-');_,total,items=parse(path.read_bytes());out=[];bad=0
    if total!=len(items):raise ValueError('missing page')
    for it in items:
        def g(k):return escape((it.findtext(k) or '').strip())
        if g('sggCd')!=code:raise ValueError('district mismatch')
        if g('cdealDay') or g('cdealType'):continue
        # 이름 없이 신고된 건물은 (지번)으로 부른다. 화면에는 '동 지번 오피스텔'로 나온다.
        name=g('offiNm') or (f"({g('jibun')})" if g('jibun') else '')
        try:
            when=date(int(g('dealYear')),int(g('dealMonth')),int(g('dealDay')))
            if not re.fullmatch(r'\d+|\d{1,3}(,\d{3})+',g('dealAmount')):raise ValueError
            price=int(g('dealAmount').replace(',',''));area=float(g('excluUseAr'));floor=int(g('floor') or 0);built=int(g('buildYear') or 0)
            if when.strftime('%Y%m')!=month or not name or not g('umdNm') or not 0<area<2000 or price<=0:raise ValueError
        except ValueError:bad+=1;continue
        out.append(((g('umdNm'),g('jibun'),name),(area,price,built,floor,when.strftime('%y.%m.%d'),g('dealingGbn')=='직거래',bool(g('rgstDate')))))
    return out,bad,len(items)

def load(out):
    return {e['id']:e for i in range(len(ORD)) for f in [out/f'o{i}.json'] if f.exists() for e in json.loads(f.read_text())}

def build(now,codes,raw=RAW,out=OUT,settle=lambda e,town=None:e):
    homes=collections.defaultdict(list);bad=total=0
    for path in window(now,codes,raw):
        rows,wrong,count=sales(path);bad+=wrong;total+=count
        for key,row in rows:homes[(path.stem[:5],*key)].append(row)
    if bad>max(20,total//200):raise RuntimeError(f'too many malformed rows {bad}/{total}')
    old=load(out);new={}
    for key,rows in homes.items():
        area,latest,rest,year=by_area(rows,now.date());code,umd,jibun,name=key;sd=sido(code,codes[code][0])
        ident=identify(key,'offi',{})[0]
        e=dict(id=ident,n=name,rg=label(sd,codes[code][1],umd),yr=latest[-1][2],ar=area,tr=[trade(x) for x in latest],sg=code,jb=jibun,um=umd)
        # 전월세 자료(auto/rent.py)가 이 건물을 부르는 번호. 앱이 전세 신고를 이을 때 쓴다.
        e['rr']=identify(key,True,{})[1][:16]
        if rest:e['sz']=rest
        if year:e['y']=year
        new[ident]=settle(e,umd)
    # 여섯 달보다 앞선 거래만 남은 곳은 그 기록을 지우지 않는다. 그 안의 거래가 사라졌으면 취소되었거나 고쳐진 것이다.
    first=months(now)[-1];first=first[2:4]+'.'+first[4:]
    for i,e in old.items():
        if i not in new and e['tr'][-1][0][:5]<first:new[i]=settle(dict(e))
    if not new or len(new)<.8*len(old):raise RuntimeError('large data reduction, review before publishing')
    parts=[[] for _ in ORD];count=collections.defaultdict(lambda:[0,0])
    for e in sorted(new.values(),key=lambda e:e['id']):
        parts[ORD.index(sido(e['sg'],codes[e['sg']][0]))].append(e);count[e['sg']]['ll' not in e]+=1
    for i,rows in enumerate(parts):(out/f'o{i}.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
    # sg: 시군구마다 [위치를 아는 곳, 모르는 곳]. n: 시도 파일마다 담긴 수.
    (out/'offi.json').write_text(json.dumps({'at':now.strftime('%y.%m.%d %H:%M'),'n':[len(p) for p in parts],'sg':dict(sorted(count.items()))},ensure_ascii=False,separators=(',',':')))
    print(f'오피스텔 {len(new)}곳, 거래 {sum(map(len,homes.values()))}건, 읽지 못한 줄 {bad}, 위치 모름 {sum(c[1] for c in count.values())}곳',flush=True)
    return len(new)

def place(settle,out=OUT):
    """새 신고를 다 받지 못한 차례에도 그사이 찾은 위치는 올라와 있는 자료에 붙인다. 거래는 건드리지 않는다."""
    info=json.loads((out/'offi.json').read_text());count=collections.defaultdict(lambda:[0,0])
    for i in range(len(info['n'])):
        path=out/f'o{i}.json';rows=[settle(e) for e in json.loads(path.read_text())]
        for e in rows:count[e['sg']]['ll' not in e]+=1
        path.write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
    info['sg']=dict(sorted(count.items()));(out/'offi.json').write_text(json.dumps(info,ensure_ascii=False,separators=(',',':')))
    print(f'오피스텔 위치 모름 {sum(c[1] for c in count.values())}곳',flush=True)

if __name__=='__main__':
    key=os.getenv('OFFICETEL_KEY','').strip() or os.getenv('DATA_GO_KR_KEY','').strip()
    if not key:print('오피스텔 매매 열쇠 없음 · 앞 자료 유지');raise SystemExit
    def request(code,month,page):
        query=urllib.parse.urlencode(dict(serviceKey=urllib.parse.unquote(key),LAWD_CD=code,DEAL_YMD=month,numOfRows=1000,pageNo=page))
        try:
            with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+SERVICE+'?'+query,timeout=20) as answer:body=answer.read().decode('utf-8-sig')
        except urllib.error.HTTPError as error:
            if error.code in (401,403):raise ProviderError(f'접근 거부 {error.code}') from None
            if error.code==429:raise ProviderError('호출 한도') from None
            raise
        if 'LIMITED_NUMBER_OF_SERVICE_REQUESTS' in body:raise ProviderError('호출 한도')
        return body
    now=datetime.now(KST);codes=json.loads(Path('auto/codes.json').read_text())
    refused,left=fetch(now,codes,request)
    if refused:print('오피스텔 매매 ·',refused,'· 0건, 앞 자료 유지')
    elif left and not(len(left)<=20 and all(complete(p) and now.timestamp()-p.stat().st_mtime<86400 for p in left)):
        from spots import settle
        print('오피스텔 매매 · 다음 차례에 이어 받음')
        if (OUT/'offi.json').exists():place(settle)
    else:
        from spots import settle
        build(now,codes,settle=settle)

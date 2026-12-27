"""한국관광공사 국문 관광정보(data.go.kr 15101578)에서 사진이 있는 밥집, 카페, 나들이 곳만 모은다.
사진은 그 장소의 자료에 붙은 것만 쓰고, 공공누리 1유형과 3유형이 아니면 버린다. 하나라도 어긋나면 앞의 자료를 그대로 둔다."""
import json,math,os,re,shutil,time,urllib.error,urllib.parse,urllib.request
from datetime import datetime,timedelta,timezone
from pathlib import Path

OUT=Path('app/facts/tour');KST=timezone(timedelta(hours=9))
API='https://apis.data.go.kr/B551011/KorService2/'
KINDS={'39':'food','12':'date','14':'date'}   # 음식점, 관광지, 문화시설
CAFE=('A05020900','FD05')                     # 카페와 찻집 갈래(옛 번호, 새 번호)
RIGHTS={'Type1':1,'Type3':3}
ROWS,MAX_CALLS,DAYS=1000,120,6
# 처음 온 사람에게 날마다 하나씩 펴는 동네. 앱의 DTOWNS 앞 네 곳과 같아야 한다.
FIRST=dict(서울숲=(37.5444,127.0374),연남동=(37.5627,126.9256),북촌=(37.5826,126.9836),석촌호수=(37.5081,127.1003))

# 이름난 동네를 한눈에 알아보게 하는 사진. 앱의 DTOWNS와 같은 이름이고, 값은 그 동네를 나타내는 관광공사 장소 번호다.
TOWNS=dict(서울숲=128611,연남동=2500201,북촌=2946075,석촌호수=754052,광안리=126078,행궁동=129437,전주한옥마을=264284,동성로=2599899)
def towns(rows):
    R={r[0]:r for r in rows};return {n:[R[i][1],R[i][5],R[i][6]] for n,i in TOWNS.items() if i in R}

# 둘이 걷고 구경하기 좋은 곳의 이름만 오늘의 한 곳으로 권한다. date-media.js의 GOOD, SKIP과 같은 말이다.
GOOD=re.compile('숲|공원|미술관|갤러리|거리|골목|호수|박물관|뮤지엄|궁|한옥|시장|타워|전망|해변|해수욕장|식물원|수목원|가옥|마을|섬|폭포|계곡|정원|성곽|다리$|책|길$|산$|등대')
SKIP=re.compile(r'^\[|전적|기념|추모|전쟁|체육|고분|묘|교육|광고|회관|병원|성당|교회|사찰|순교|독립|형무소')

def first(rows):
    """동네마다 가까운 나들이 곳 열둘. 앱이 켜지는 동안 사진 한 장을 먼저 띄울 때 쓴다. 자르면 안 되는 3유형 사진은 뺀다."""
    def far(a,r):return math.hypot((a[0]-r[2])*111195,(a[1]-r[3])*111195*math.cos(math.radians((a[0]+r[2])/2)))
    return {n:sorted((r for r in rows if r[4]=='date' and r[5]==1 and far(a,r)<=5000 and GOOD.search(r[1]) and not SKIP.search(r[1])),key=lambda r:far(a,r))[:12] for n,a in FIRST.items()}

def cell(lat,lng):
    """0.1도 칸. 화면은 고른 자리 둘레의 칸만 받는다."""
    return f'{math.floor(lat*10+1e-6)}_{math.floor(lng*10+1e-6)}'

def row(x):
    """[번호, 이름, 위도, 경도, 갈래, 사진 유형, 사진 주소] 또는 None."""
    kind=KINDS.get(str(x.get('contenttypeid')));right=RIGHTS.get(x.get('cpyrhtDivCd'));name=re.sub(r'\s+',' ',str(x.get('title') or '')).strip()
    try:lat,lng=float(x['mapy']),float(x['mapx'])
    except (KeyError,TypeError,ValueError):return None
    pic=re.sub('^http:','https:',str(x.get('firstimage') or ''))
    u=urllib.parse.urlsplit(pic)
    if not(kind and right and name and re.fullmatch(r'\d+',str(x.get('contentid'))) and 32<lat<39.5 and 124<lng<132):return None
    if u.scheme!='https' or not(u.hostname or '').endswith('.visitkorea.or.kr') or re.search(r'[\s"\'<>]',pic):return None
    if kind=='food' and (x.get('cat3')==CAFE[0] or str(x.get('lclsSystm2') or '').startswith(CAFE[1])):kind='cafe'
    return [int(x['contentid']),name[:60],round(lat,5),round(lng,5),kind,right,pic]

def ask(key,kind,page,tries=3):return call(key,'areaBasedList2',dict(arrange='Q',contentTypeId=kind,numOfRows=ROWS,pageNo=page),tries)

def call(key,way,q,tries=3):
    q=dict(q,serviceKey=key,MobileOS='ETC',MobileApp='uriteo',_type='json')
    for i in range(tries):
        try:
            with urllib.request.urlopen(API+way+'?'+urllib.parse.urlencode(q),timeout=30) as r:doc=json.loads(r.read());break
        # 오류 글에는 열쇠가 든 주소가 섞일 수 있어 번호와 종류만 남긴다.
        except urllib.error.HTTPError as e:
            if e.code in(401,403):raise PermissionError('활용신청이 필요하거나 아직 열리지 않음') from None
            why=str(e.code)
        except (OSError,ValueError) as e:why=type(e).__name__+' '+type(getattr(e,'reason',None)).__name__
        # 깃허브의 어떤 컴퓨터에서는 이 서버에 닿지 않는다. 몇 번 묻고 안 되면 다음 차례의 다른 컴퓨터에 맡긴다.
        if i==tries-1:raise (ConnectionError if 'Timeout' in why or 'URLError' in why else RuntimeError)('관광 자료 '+why)
        time.sleep(5*(i+1))
    try:
        head,body=doc['response']['header'],doc['response']['body']
        if head['resultCode']!='0000':raise RuntimeError('관광 자료 응답 '+str(head['resultCode'])[:8])
        items=(body.get('items') or {}).get('item') or []
        return int(body['totalCount']),items if isinstance(items,list) else [items]
    except (KeyError,TypeError,AttributeError):raise RuntimeError('관광 자료 모양이 바뀜') from None

def collect(key,ask=ask):
    rows,seen,calls={},0,0
    for kind in KINDS:
        page,got=1,0
        while True:
            calls+=1
            if calls>MAX_CALLS:raise RuntimeError('조회 횟수가 예상보다 많아 멈춤')
            total,items=ask(key,kind,page);got+=len(items)
            for x in items:
                r=row(x)
                if r:rows[r[0]]=r
            if got>=total:break
            if not items:raise RuntimeError('관광 자료가 중간에 끊김')
            page+=1
        seen+=got
    return rows,seen

def save(rows,out=OUT,today=None):
    before=0
    try:before=json.loads((out/'index.json').read_text())['total']
    except (OSError,ValueError,KeyError):pass
    if not rows or len(rows)<before*.7:raise RuntimeError(f'사진이 있는 곳이 너무 적음({before} → {len(rows)})')
    cells={}
    for r in sorted(rows.values()):cells.setdefault(cell(r[2],r[3]),[]).append(r)
    tmp=out.with_name(out.name+'.tmp');shutil.rmtree(tmp,ignore_errors=True);tmp.mkdir(parents=True)
    dump=lambda f,d:(tmp/f).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
    for k,L in cells.items():dump(k+'.json',L)
    dump('first.json',first(rows.values()))
    dump('towns.json',towns(rows.values()))
    dump('index.json',dict(asOf=today or datetime.now(KST).date().isoformat(),total=len(rows),cells=sorted(cells),source='한국관광공사 국문 관광정보 서비스',license='이용허락범위 제한 없음, 사진은 공공누리 1유형과 3유형',url='https://www.data.go.kr/data/15101578/openapi.do'))
    shutil.rmtree(out,ignore_errors=True);tmp.rename(out)

def fresh(out=OUT,now=None):
    try:return ((now or datetime.now(KST)).date()-datetime.fromisoformat(json.loads((out/'index.json').read_text())['asOf']).date()).days<DAYS
    except (OSError,ValueError,KeyError):return False

def main():
    key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
    if not key:return print('열쇠가 없어 건너뜀')
    if fresh():return print('받은 지 엿새가 안 되어 건너뜀')
    try:rows,seen=collect(key)
    except (PermissionError,ConnectionError) as e:return print('::warning::이번에는 받지 못함, 앞의 자료를 그대로 둠:',e)
    save(rows);print('살펴본 곳',seen,'· 사진을 쓸 수 있는 곳',len(rows))

if __name__=='__main__':main()

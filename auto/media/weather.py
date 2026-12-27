"""기상청 단기예보(data.go.kr 15084084, 공공누리 1유형)를 전국 0.25도 칸마다 받아 파일 하나로 만든다.
앱은 이 파일 하나만 통째로 받아 기기 안에서 가까운 칸을 고른다. 그래서 사용자의 자리가 밖으로 나가지 않는다."""
import json,math,os,statistics,sys,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timedelta,timezone
from pathlib import Path

TOUR=Path('app/facts/tour');KST=timezone(timedelta(hours=9))
API='https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst'
MAX_CELLS,DAYS,MIN_OK=320,3,.8   # 하루 여덟 번 받아도 무료 횟수(하루 10,000번)의 절반 안

def cell(lat,lng):return f'{math.floor(lat*4+1e-6)}_{math.floor(lng*4+1e-6)}'

def grid(lat,lng):
    """위도와 경도를 기상청 5km 격자 번호로(기상청 활용가이드의 람베르트 정각원추 식)."""
    r=math.pi/180;re=6371.00877/5;a,b,o=30*r,60*r,126*r
    sn=math.log(math.cos(a)/math.cos(b))/math.log(math.tan(math.pi/4+b/2)/math.tan(math.pi/4+a/2))
    sf=math.tan(math.pi/4+a/2)**sn*math.cos(a)/sn
    ro=re*sf/math.tan(math.pi/4+38*r/2)**sn;ra=re*sf/math.tan(math.pi/4+lat*r/2)**sn
    t=(lng*r-o)*sn
    return int(ra*math.sin(t)+43+.5),int(ro-ra*math.cos(t)+136+.5)

def points(tour=TOUR):
    """칸마다 갈 곳이 몰린 자리 하나. 산꼭대기나 바다 한가운데의 날씨를 쓰지 않으려고, 밥집과 카페가 있으면 그것만으로 가운데 값을 내고 거기에 가장 가까운 실제 장소를 고른다."""
    C={}
    for f in sorted(tour.glob('*_*.json')):
        for r in json.loads(f.read_text()):C.setdefault(cell(r[2],r[3]),[]).append((r[2],r[3],r[4]!='date'))
    out={}
    for k,L in C.items():
        L=[x for x in L if x[2]] or L
        m=[statistics.median(x[i] for x in L) for i in(0,1)]
        out[k]=grid(*min(L,key=lambda x:(x[0]-m[0])**2+(x[1]-m[1])**2)[:2])
    if not out or len(out)>MAX_CELLS:raise RuntimeError(f'칸 수가 예상과 다름({len(out)})')
    return out

def base(now):
    """가장 최근 발표. 2시부터 세 시간마다 나오고 10분쯤 뒤에 받을 수 있어 15분을 둔다."""
    t=now-timedelta(minutes=15);h=(t.hour-2)//3*3+2
    if t.hour<2:t-=timedelta(days=1);h=23
    return t.replace(hour=h,minute=0,second=0,microsecond=0)

def read(items):
    """{날짜시각: [기온, 하늘, 강수 모양, 강수 확률]}. 빠진 값이 있는 때는 버린다."""
    T={}
    for x in items:
        if x.get('category') in('TMP','SKY','PTY','POP') and str(x.get('fcstTime'))[:2] in('00','03','06','09','12','15','18','21'):
            try:T.setdefault(x['fcstDate']+x['fcstTime'][:2],{})[x['category']]=round(float(x['fcstValue']))
            except (KeyError,TypeError,ValueError):pass
    return {k:[v['TMP'],v['SKY'],v['PTY'],v['POP']] for k,v in T.items() if len(v)==4 and -50<v['TMP']<50 and v['SKY'] in(1,3,4) and v['PTY'] in(0,1,2,3,4) and 0<=v['POP']<=100}

def ask(key,at,xy,tries=3):
    q=dict(serviceKey=key,dataType='JSON',numOfRows=1000,pageNo=1,base_date=at.strftime('%Y%m%d'),base_time=at.strftime('%H%M'),nx=xy[0],ny=xy[1])
    for i in range(tries):
        try:
            with urllib.request.urlopen(API+'?'+urllib.parse.urlencode(q),timeout=20) as r:doc=json.loads(r.read())
            code=str(doc['response']['header']['resultCode'])
            if code=='00':return read(doc['response']['body']['items']['item'])
            why='응답 '+code[:4]
        # 오류 글에는 열쇠가 든 주소가 섞일 수 있어 번호와 종류만 남긴다.
        except urllib.error.HTTPError as e:
            if e.code in(401,403):raise PermissionError('활용신청이 필요하거나 아직 열리지 않음') from None
            why=str(e.code)
        except (OSError,ValueError,KeyError,TypeError) as e:why=type(e).__name__
        if i<tries-1:time.sleep(3*(i+1))
    raise ConnectionError('날씨 자료 '+why)

def build(got,at):
    """때를 한 번만 적고 칸마다 같은 차례로 늘어놓는다. 어떤 칸에 없는 때는 null."""
    end=(at+timedelta(days=DAYS)).strftime('%Y%m%d%H');hours=sorted({h for v in got.values() for h in v if h<=end})
    return dict(at=at.isoformat(),source='기상청 단기예보',license='공공누리 1유형',url='https://www.data.go.kr/data/15084084/openapi.do',hours=hours,cells={k:[v.get(h) for h in hours] for k,v in sorted(got.items())})

def had(old,at):
    try:return json.loads(Path(old).read_text())['at']==at.isoformat()
    except (OSError,ValueError,KeyError,TypeError):return False

def main(out,old=''):
    key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
    if not key:return print('열쇠가 없어 건너뜀')
    at=base(datetime.now(KST));got,bad={},{}
    if had(old,at):return print('이 발표는 이미 받아 건너뜀')
    P=points()
    try:
        # 하나를 먼저 물어, 서버에 닿지 않거나 신청이 안 된 날에는 거기서 멈춘다.
        k0=next(iter(P));got[k0]=ask(key,at,P[k0],1)
        def one(k):
            try:return k,ask(key,at,P[k]),''
            except ConnectionError as e:return k,None,str(e)
        with ThreadPoolExecutor(6) as E:
            for k,v,why in E.map(one,[k for k in P if k!=k0]):
                if v:got[k]=v
                else:bad[why]=bad.get(why,0)+1
    except (PermissionError,ConnectionError) as e:return print('::warning::이번에는 받지 못함, 앞의 자료를 그대로 둠:',e)
    if len(got)<len(P)*MIN_OK:return print(f'::warning::받은 칸이 너무 적어 앞의 자료를 그대로 둠({len(got)}/{len(P)})',bad)
    doc=build(got,at);Path(out).write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':')))
    print('발표',doc['at'],'· 칸',len(got),'/',len(P),'· 때',len(doc['hours']),'·',Path(out).stat().st_size,'바이트',bad or '')

if __name__=='__main__':main(*sys.argv[1:3])

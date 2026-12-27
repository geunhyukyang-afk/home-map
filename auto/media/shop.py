"""밥집과 카페의 영업시간, 쉬는 날, 대표 메뉴, 주차. 한국관광공사 소개정보(data.go.kr 15101578)에서 하루 몫만큼 묻고 쌓는다.
글은 짧게 다듬어 그대로 옮긴다. 때가 하나로 정해질 때만 숫자로도 적어 화면이 '영업 중'을 말할 수 있게 한다."""
import json,math,os,re,sys,time,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
sys.path[:0]=[str(Path(__file__).parent)]
import cost,tour

OUT=Path('app/facts/shop');FREE='이용허락범위 제한 없음'
DAY,KEEP,LIMIT=600,90,600     # 하루에 묻는 가게 수, 다시 보는 날, 쓰는 초. 하루 무료 1,000번을 나들이 곳과 나눠 쓴다.
# 앱의 이름난 동네(DTOWNS). 이 둘레부터 채운다.
TOWNS=((37.5444,127.0374),(37.5627,126.9256),(37.5826,126.9836),(37.5081,127.1003),(35.1532,129.1187),(37.2825,127.0146),(35.815,127.153),(35.8693,128.5956))

def far(a,r):return math.hypot((a[0]-r[2])*111195,(a[1]-r[3])*111195*math.cos(math.radians(r[2])))
def short(v,n=80):
    t=re.sub(r'\s*/\s*(/\s*)*',' / ',cost.text(v)).strip(' /-·');return t if len(t)<=n else t[:n-1].rstrip(' /,·')+'…'

def facts(x):
    """소개정보 한 곳 -> 있는 것만 담은 줄."""
    v={k:short(x.get(c),n) for k,c,n in (('t','opentimefood',70),('r','restdatefood',50),('f','firstmenu',40),('m','treatmenu',90),('p','parkingfood',40),('c','infocenterfood',30))}
    v={k:t for k,t in v.items() if t and not re.fullmatch(r'(없음|정보 ?없음|-|\.)',t) or k in('p','r') and t=='없음'}
    if 'c' in v and not re.fullmatch(r'[0-9][0-9\- ]{6,16}',v['c']):v.pop('c')
    # 요일마다 다르거나 쉬는 시간이 끼면 비운다.
    o=cost.hours(x.get('opentimefood'),x.get('restdatefood'))
    if o and o.get('h') and 'off' in o:v['o']=[*o['h'][0],o['off']]
    return v

def pick(rows,at,today,n):
    now=datetime.fromisoformat(today);old=lambda i:9999 if i not in at else (now-datetime.fromisoformat(at[i][0])).days
    seoul=lambda r:0 if 37.42<r[2]<37.7 and 126.76<r[3]<127.19 else 1
    def rank(r):
        d=min(far(a,r) for a in TOWNS);i=str(r[0]);return (i in at,0 if d<=3000 else 1,seoul(r) if d>3000 else 0,-old(i),d if d<=3000 else r[0])
    return sorted((r for r in rows if r[4] in('food','cafe') and old(str(r[0]))>=KEEP),key=rank)[:max(0,n)]

def main(get=cost.intro,today=None,key=None):
    """물은 수를 돌려준다. 같은 날 두 번 돌아도 하루 몫을 넘지 않는다."""
    today=today or datetime.now(tour.KST).date().isoformat();key=key or urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
    if not key:return print('열쇠가 없어 건너뜀') or 0
    I=cost.read(OUT/'index.json',{});used=I.get('asked',0) if I.get('day')==today else 0
    rows=[r for f in sorted(tour.OUT.glob('*_*.json')) for r in json.loads(f.read_text())];where={str(r[0]):tour.cell(r[2],r[3]) for r in rows}
    at={i:v for f in OUT.glob('*_*.json') for i,v in cost.read(f,{}).items() if i in where}
    todo=pick(rows,at,today,DAY-used)
    if not todo:return print('가게 정보: 오늘 몫을 다 봄') or 0
    t0=time.time()
    def look(r):
        if time.time()-t0>LIMIT:return None
        x=get(key,r[0],'39');return None if x is None else (str(r[0]),[today,facts(x)])
    with ThreadPoolExecutor(8) as E:got=[g for g in E.map(look,todo) if g]
    if len(got)<len(todo)*.3:print('::warning::거의 받지 못해 앞의 자료를 그대로 둠:',len(got),'/',len(todo));return len(todo)
    at.update(got);cells={}
    for i,v in sorted(at.items(),key=lambda x:int(x[0])):cells.setdefault(where[i],{})[i]=v
    for c,v in cells.items():cost.write(OUT/f'{c}.json',v)
    for f in OUT.glob('*_*.json'):
        if f.stem not in cells:f.unlink()
    V=[v[1] for v in at.values()];n=lambda k:sum(k in v for v in V)
    cost.write(OUT/'index.json',dict(asOf=today,day=today,asked=used+len(todo),total=len(V),cells=sorted(cells),source='한국관광공사 국문 관광정보 서비스 소개정보',license=FREE,url='https://www.data.go.kr/data/15101578/openapi.do'))
    print('가게 정보: 이번',len(got),'· 모두',len(V),'· 영업시간',n('t'),'(숫자',n('o'),') · 메뉴',n('m')+0,'· 쉬는 날',n('r'),'· 주차',n('p'))
    for i,v in got[:12]:print('  ',i,json.dumps(v[1],ensure_ascii=False))
    return len(todo)

if __name__=='__main__':main()

"""한국관광공사가 만든 여행코스(data.go.kr 15101578, 갈래 25)를 하루에 걸어서나 차로 도는 데이트 코스로 추린다.
코스 이름, 장소 이름, 차례는 받은 그대로 쓴다. 자리를 못 찾은 장소가 하나라도 있는 코스는 버린다."""
import json,math,os,re,sys,time,urllib.parse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import tour

OUT=Path('app/facts/course.json')
KINDS={'12':'date','14':'date','15':'date','28':'date','38':'date','39':'food'}   # 관광지, 문화시설, 축제, 레포츠, 쇼핑, 음식점
MAX_ASK,DAYS,LEG,ALL=900,25,8000,20000   # 자세히 묻기는 하루 1,000번까지 무료

def far(a,b):
    r=math.pi/180;x=(b[1]-a[1])*r*math.cos((a[0]+b[0])/2*r);y=(b[0]-a[0])*r
    return math.hypot(x,y)*6371000

def pages(key,kind,ask=tour.ask):
    out,page,got=[],1,0
    while page<40:
        total,items=ask(key,kind,page);out+=items;got+=len(items)
        if got>=total or not items:return out
        page+=1
    raise RuntimeError('조회 횟수가 예상보다 많아 멈춤')

def spots(rows):
    out={}
    for x in rows:
        try:lat,lng=float(x['mapy']),float(x['mapx'])
        except (KeyError,TypeError,ValueError):continue
        if 32<lat<39.5 and 124<lng<132:out[str(x.get('contentid'))]=[round(lat,5),round(lng,5),KINDS[str(x.get('contenttypeid'))]]
    return out

def course(x,parts,at):
    """[번호, 이름, [[장소 번호, 이름, 위도, 경도, 갈래], …]] 또는 버린 까닭."""
    title=re.sub(r'\s+',' ',str(x.get('title') or '')).strip();S=[]
    try:parts=sorted(parts,key=lambda p:int(p['subnum']))
    except (KeyError,TypeError,ValueError):return '차례 없음'
    for p in parts:
        i,name=str(p.get('subcontentid') or ''),re.sub(r'\s+',' ',str(p.get('subname') or '')).strip()
        if not name:return '이름 없음'
        if i not in at:return '자리 모름'
        if any(s[0]==int(i) for s in S):continue
        S.append([int(i),name[:60],*at[i]])
    if not title or not 2<=len(S)<=7:return '장소 수'
    L=[far(a[2:4],b[2:4]) for a,b in zip(S,S[1:])]
    return '멀리 흩어짐' if max(L)>LEG or sum(L)>ALL else [int(x['contentid']),title[:80],S]

def fresh(now):
    try:return (now.date()-datetime.fromisoformat(json.loads(OUT.read_text())['asOf']).date()).days<DAYS
    except (OSError,ValueError,KeyError):return False

def main():
    key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip());now=datetime.now(tour.KST)
    if not key:return print('열쇠가 없어 건너뜀')
    if fresh(now):return print('받은 지 얼마 안 되어 건너뜀')
    try:
        L=pages(key,'25')[:MAX_ASK];at={}
        for k in KINDS:at.update(spots(pages(key,k)))
        def one(x):
            try:return x,tour.call(key,'detailInfo2',dict(contentId=x['contentid'],contentTypeId=25,numOfRows=50,pageNo=1))[1]
            except ConnectionError:return x,None
        with ThreadPoolExecutor(5) as E:got=list(E.map(one,L))
    except (PermissionError,ConnectionError) as e:return print('::warning::이번에는 받지 못함, 앞의 자료를 그대로 둠:',e)
    lost=sum(p is None for _,p in got)
    if lost>len(got)*.1:return print('::warning::못 받은 코스가 많아 앞의 자료를 그대로 둠:',lost,'/',len(got))
    R=[course(x,p,at) for x,p in got if p is not None];rows=sorted(r for r in R if isinstance(r,list))
    print('코스',len(L),'· 쓸 수 있는 것',len(rows),'· 버린 까닭',dict(Counter(r for r in R if isinstance(r,str))),'· 못 받음',lost)
    before=0
    try:before=len(json.loads(OUT.read_text())['list'])
    except (OSError,ValueError,KeyError):pass
    if not rows or len(rows)<before*.7:raise RuntimeError(f'코스가 너무 적음({before} → {len(rows)})')
    OUT.write_text(json.dumps(dict(asOf=now.date().isoformat(),source='한국관광공사 국문 관광정보 서비스 여행코스',license='이용허락범위 제한 없음',url='https://www.data.go.kr/data/15101578/openapi.do',list=rows),ensure_ascii=False,separators=(',',':')))

if __name__=='__main__':main()

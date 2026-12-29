"""한국관광공사가 만든 여행코스(data.go.kr 15101578, 갈래 25)를 하루에 걸어서나 차로 도는 데이트 코스로 추린다.
코스 이름, 장소 이름, 차례는 받은 그대로 쓰되 식당은 뺀다. 자리를 못 찾은 장소가 하나라도 있는 코스는 버린다."""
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
        # 오래전에 적힌 식당은 지금 문을 여는지 알 수 없어 뺀다. 밥집은 앱의 맛집 찾기가 맡는다.
        if re.match('(아침|점심|저녁) ?식사',name) or (i in at and at[i][2]=='food'):continue
        if i not in at:return '자리 모름'
        if any(s[0]==int(i) for s in S):continue
        S.append([int(i),name[:60],*at[i]])
    if not title or not 2<=len(S)<=7:return '장소 수'
    L=[far(a[2:4],b[2:4]) for a,b in zip(S,S[1:])]
    return '멀리 흩어짐' if max(L)>LEG or sum(L)>ALL else [int(x['contentid']),title[:80],S]

def old():
    try:d=json.loads(OUT.read_text());return d if isinstance(d['list'],list) else {}
    except (OSError,ValueError,KeyError,TypeError):return {}

def fresh(d,now):return bool(d.get('asOf')) and not d.get('left') and (now.date()-datetime.fromisoformat(d['asOf']).date()).days<DAYS

def merge(d,L,got,at,now):
    """끊겨서 못 물은 코스는 left에 적고, 다음 번에 그것만 이어서 묻는다. 그동안은 앞의 코스를 그대로 둔다."""
    R={x['contentid']:course(x,p,at) for x,p in got if p is not None};ask_=set(d['left']) if d.get('left') else None
    left=sorted(int(x['contentid']) for x in L if x['contentid'] not in R and (ask_ is None or int(x['contentid']) in ask_))
    now_={int(x['contentid']) for x in L};keep=[c for c in d.get('list',[]) if c[0] in now_ and str(c[0]) not in R]
    rows=sorted(keep+[r for r in R.values() if isinstance(r,list)])
    return dict(asOf=now.date().isoformat(),source='한국관광공사 국문 관광정보 서비스 여행코스',license='이용허락범위 제한 없음',url='https://www.data.go.kr/data/15101578/openapi.do',left=left,list=rows),Counter(r for r in R.values() if isinstance(r,str))

def main():
    key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip());now=datetime.now(tour.KST);d=old()
    if not key:return print('열쇠가 없어 건너뜀')
    if fresh(d,now):return print('받은 지 얼마 안 되어 건너뜀')
    try:
        L=pages(key,'25');at={}
        for k in KINDS:at.update(spots(pages(key,k)))
    except (PermissionError,ConnectionError,RuntimeError) as e:return print('::warning::이번에는 받지 못함, 앞의 자료를 그대로 둠:',e)
    todo=[x for x in L if not d.get('left') or int(x['contentid']) in d['left']][:MAX_ASK];bad=[]
    def one(x):
        # 여러 번 끊기거나 하루 횟수가 끝나면 더 묻지 않는다.
        if len(bad)>=15:return x,None
        try:return x,tour.call(key,'detailInfo2',dict(contentId=x['contentid'],contentTypeId=25,numOfRows=50,pageNo=1),2)[1]
        except (ConnectionError,RuntimeError) as e:bad.append(str(e));return x,None
    with ThreadPoolExecutor(4) as E:got=list(E.map(one,todo))
    doc,why=merge(d,L,got,at,now)
    print('코스',len(L),'· 물은 것',len(todo),'· 쓸 수 있는 것',len(doc['list']),'· 버린 까닭',dict(why),'· 남은 것',len(doc['left']),'· 끊김',dict(Counter(bad)))
    if len(doc['list'])<len(d.get('list',[]))*.7:raise RuntimeError('코스가 너무 적음')
    if doc['list']:OUT.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':')))

if __name__=='__main__':main()

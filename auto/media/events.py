"""한국관광공사 국문 관광정보(data.go.kr 15101578)의 행사 조회로 앞으로 열리거나 열리는 중인 행사만 모은다.
날짜와 자리가 없는 것은 버리고, 사진은 공공누리 1유형과 3유형만 쓴다. 하나라도 어긋나면 앞의 자료를 그대로 둔다."""
import json,os,re,sys,urllib.parse
from datetime import datetime,timedelta
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import tour

OUT=Path('app/facts/events.json')
BACK,AHEAD,MAX_ASK=200,120,300   # 며칠 전에 시작한 것까지, 며칠 뒤 것까지, 하루에 자세히 묻는 수(한도 1,000번)

def day(v):
    m=re.fullmatch(r'(20\d\d)(\d\d)(\d\d)',str(v or '').strip())
    if not m:return ''
    try:return datetime(*map(int,m.groups())).date().isoformat()
    except ValueError:return ''

def text(s,n):
    t=re.sub(r'\s+',' ',re.sub(r'(?<=\S)- ',' · ',re.sub(r'<[^>]*>',' ',str(s or ''))).replace('&nbsp;',' ').replace('&amp;','&')).strip(' -·')
    return t if len(t)<=n else t[:n-1].rstrip()+'…'

def kind(name):
    """이름의 낱말로만 나눈다. 모르면 빈 글."""
    for k,p in (('해맞이','해맞이|해돋이|해넘이|일출|타종|카운트다운'),('마켓','마켓|장터|플리|벼룩'),('전시','전시|미술|아트|비엔날레|사진|디자인|공예|도자|박람회|기획전'),('겨울 축제','겨울|눈꽃|눈축제|얼음|빙|스노우|썰매|산천어|송어|동장군|꽁꽁'),('빛 축제','빛|불꽃|불빛|야행|야간|조명|루미|별빛|달빛|크리스마스|트리|라이트|레이저'),('꽃 축제','꽃|벚|장미|수국|국화|단풍|정원|억새|튤립|매화|유채'),('먹거리 축제','음식|미식|맛|먹거리|커피|빵|딸기|와인|맥주|치킨|김장|김치|축산|한우|대게|굴|곶감|군밤|오뎅|숭어'),('공연','음악|재즈|콘서트|뮤직|공연|연극|뮤지컬|버스킹|국악|가요')):
        if re.search(p,name):return k
    return ''

def link(s):
    m=re.search(r'https?://[^\s"\'<>]+',str(s or ''));u=m.group(0) if m else ''
    # 인스타그램 주소는 넣지 않는다.
    return u if len(u)<200 and 'instagram.com' not in u and re.fullmatch(r'https?://[\w.-]+\.[a-z]{2,}(?:[/:?#][^\s]*)?',u) else ''

def row(x,today):
    """[번호, 이름, 위도, 경도, 시작, 끝, 주소(시군구까지), 갈래, 사진 유형, 사진] 또는 None."""
    a,b,name=day(x.get('eventstartdate')),day(x.get('eventenddate')),text(x.get('title'),60)
    try:lat,lng=float(x['mapy']),float(x['mapx'])
    except (KeyError,TypeError,ValueError):return None
    if not(a and b and a<=b and b>=today and name and re.fullmatch(r'\d+',str(x.get('contentid'))) and 32<lat<39.5 and 124<lng<132):return None
    if a>(datetime.fromisoformat(today)+timedelta(days=AHEAD)).date().isoformat():return None
    right=tour.RIGHTS.get(x.get('cpyrhtDivCd'));pic=re.sub('^http:','https:',str(x.get('firstimage') or ''));u=urllib.parse.urlsplit(pic)
    if not right or u.scheme!='https' or not(u.hostname or '').endswith('.visitkorea.or.kr') or re.search(r'[\s"\'<>]',pic):right,pic=0,''
    return [int(x['contentid']),name,round(lat,5),round(lng,5),a,b,' '.join(text(x.get('addr1'),80).split()[:3]),kind(name),right,pic]

def more(key,i,call=tour.call):
    """{place, time, fee, book, home} 가운데 있는 것만."""
    _,A=call(key,'detailIntro2',dict(contentId=i,contentTypeId=15));_,B=call(key,'detailCommon2',dict(contentId=i))
    a=A[0] if A else {};b=B[0] if B else {}
    o=dict(place=text(a.get('eventplace'),60),time=text(a.get('playtime'),80),fee=text(a.get('usetimefestival'),80),home=link(a.get('eventhomepage')) or link(b.get('homepage')))
    return {k:v for k,v in o.items() if v}

def merge(rows,old,today):
    """처음 본 날(born)과 날짜가 바뀐 것(chg: [바뀐 날, 전 시작, 전 끝])을 이어 간다. 처음 받는 날의 것은 모두 새것이라 하지 않는다."""
    P={x['r'][0]:x for x in (old or {}).get('list',[])};L=[]
    for r in rows:
        p=P.get(r[0]);x=dict(r=r,born=p.get('born','') if p else (today if P else ''))
        if p:
            if p.get('more') is not None:x['more']=p['more']
            if p['r'][4:6]!=r[4:6]:x['chg']=[today,*p['r'][4:6]]
            elif p.get('chg'):x['chg']=p['chg']
        L.append(x)
    return sorted(L,key=lambda x:(x['r'][4],x['r'][0]))

def main():
    key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip());today=datetime.now(tour.KST).date().isoformat()
    if not key:return print('열쇠가 없어 건너뜀')
    try:old=json.loads(OUT.read_text())
    except (OSError,ValueError):old={}
    if old.get('asOf')==today:return print('오늘 이미 받아 건너뜀')
    since=(datetime.fromisoformat(today)-timedelta(days=BACK)).strftime('%Y%m%d');items=[];page=1
    try:
        while page<20:
            total,got=tour.call(key,'searchFestival2',dict(arrange='A',eventStartDate=since,numOfRows=tour.ROWS,pageNo=page));items+=got
            if len(items)>=total or not got:break
            page+=1
    except (PermissionError,ConnectionError) as e:return print('::warning::이번에는 받지 못함, 앞의 자료를 그대로 둠:',e)
    rows=[r for r in (row(x,today) for x in items) if r]
    live=sum(1 for x in old.get('list',[]) if x['r'][5]>=today)
    if len(items)<total*.95 or not rows or len(rows)<live*.5:raise RuntimeError(f'행사가 너무 적음({live} → {len(rows)})')
    L=merge(rows,old,today);asked=0
    # 자세한 것은 곧 열리는 것부터 묻는다. 날짜가 바뀐 것은 다시 묻는다.
    for x in L:
        if asked>=MAX_ASK:break
        if x.get('more') is not None and (x.get('chg') or [''])[0]!=today:continue
        try:x['more']=more(key,x['r'][0]);asked+=1
        except (PermissionError,ConnectionError,RuntimeError) as e:print('::warning::자세한 것은 다음에 이어서:',e);break
    OUT.write_text('{"asOf":"'+today+'","source":"한국관광공사 국문 관광정보 서비스","license":"이용허락범위 제한 없음, 사진은 공공누리 1유형과 3유형","list":[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in L)+'\n]}\n')
    print('살펴본 행사',len(items),'· 쓰는 행사',len(L),'· 새로',sum(x['born']==today for x in L),'· 자세히 물음',asked,'· 사진',sum(bool(x['r'][8]) for x in L))

if __name__=='__main__':main()

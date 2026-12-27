"""지금 뜨는 검색어를 구글 트렌드가 내보내기로 열어 둔 급상승 목록(RSS)에서 받는다.
구글 도움말: 트렌드 자료는 출처를 적으면 쓸 수 있다(https://support.google.com/trends/answer/4365538).
목록의 말과 때만 담는다. 함께 오는 기사 제목은 가릴 말이 있는지 보는 데만 쓰고 어디에도 적지 않는다.
trend 가지에 마지막 것 하나만 둔다. 앱을 새로 올리지 않아도 바뀐다."""
import json,re,sys,time,urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path

SRC='https://trends.google.com/trending/rss?geo=KR'
HT='{https://trends.google.com/trending/rss}'
TOP,KEEP=10,24*3600
# 사고, 범죄, 죽음, 몸, 정치 싸움처럼 놀러 갈 곳을 찾는 화면에 어울리지 않는 말은 뺀다.
BAD=re.compile(r'사망|숨진|숨져|별세|부고|사고|참사|추락|침몰|화재|폭발|붕괴|실종|시신|자살|극단|살인|살해|흉기|폭행|성폭|성추|성범죄|강간|마약|범죄|범인|체포|구속|징역|기소|재판|탈세|횡령|사기|도박|음주|테러|전쟁|공습|미사일|지진|탄핵|계엄|대선|총선|국회의원|대통령|야동|노출|열애|이혼|불륜|학폭|논란')
PLACE=re.compile(r'(수목원|식물원|동물원|공원|축제|시장|카페|맛집|해수욕장|해변|박물관|미술관|전시회?|팝업|아쿠아리움|케이블카|온천|스키장|눈썰매장|빙어|야시장|마을|호수|계곡|휴양림|전망대|거리|궁|성당|사찰)$')
FOOD=re.compile(r'(국밥|칼국수|국수|라면|라멘|파스타|피자|버거|치킨|삼겹살|초밥|방어|대게|굴|떡볶이|김밥|만두|빵|케이크|쿠키|도넛|베이글|마카롱|초콜릿|붕어빵|호떡|탕후루|빙수|커피|와인|막걸리|곰탕|냉면|짬뽕|돈까스|샤브샤브|쌀국수|딤섬|훠궈|마라탕)$')
flat=lambda s:re.sub(r'\s','',s).lower()

def names(root=Path('app/facts/tour')):
    """앱이 아는 관광지와 가게 이름."""
    out=set()
    for f in root.glob('*.json'):
        for x in json.loads(f.read_text()):
            if isinstance(x,list) and len(x)>1 and len(flat(str(x[1])))>=3:out.add(flat(str(x[1])))
    return out

def read(xml,known=frozenset()):
    """[말, 처음 뜬 때(초), 앱에서 찾을 곳이면 1]을 구글이 준 차례대로."""
    out=[]
    for it in ET.fromstring(xml).iter('item'):
        t=re.sub(r'\s+',' ',it.findtext('title') or '').strip()
        news=' '.join(n.text or '' for n in it.iter(HT+'news_item_title'))
        if not 2<=len(t)<=24 or BAD.search(t+' '+news):continue
        try:at=int(parsedate_to_datetime(it.findtext('pubDate') or '').timestamp())
        except (TypeError,ValueError):continue
        out.append([t,at,int(flat(t) in known or bool(PLACE.search(t) or FOOD.search(t)))])
    return out

def join(new,old,now):
    """지금 목록이 먼저, 모자라면 하루 안에 떴던 말로 채운다. 겹치는 말은 한 번만."""
    out=[];seen=set()
    for x in new+[o for o in sorted(old,key=lambda o:-o[1]) if not BAD.search(o[0])]:
        k=flat(x[0])
        if k in seen or not 0<=now-x[1]<KEEP:continue
        seen.add(k);out.append(x)
    return out[:TOP]

def main(path,old):
    now=int(time.time())
    try:had=json.loads(Path(old).read_text())['L']
    except (OSError,ValueError,KeyError):had=[]
    req=urllib.request.Request(SRC,headers={'User-Agent':'Mozilla/5.0'})
    with urllib.request.urlopen(req,timeout=30) as r:new=read(r.read(),names())
    L=join(new,had,now);print('새로 받은 말',len(new),'· 담은 말',len(L),'· 앱에서 찾을 곳',sum(x[2] for x in L))
    if L:Path(path).write_text(json.dumps({'at':now,'L':L},ensure_ascii=False,separators=(',',':')))

if __name__=='__main__':main(*sys.argv[1:3])

"""데이트 코스에 넣을 공연. 공연예술통합전산망(KOPIS, www.kopis.or.kr) 공개 자료에서 앞으로 30일 안의 연극, 뮤지컬, 대중음악 콘서트를 하루 한 번 받는다.
인증키(KOPIS_KEY)가 없으면 아무것도 하지 않는다. 포스터는 쓸 수 있다는 말이 안내에 없어 받지 않는다. 표가 남았는지는 이 자료에 없다.
요일별 시작 시각과 걸리는 시간이 적힌 공연만 남긴다. 앱은 고른 날 그 요일에 시작 시각이 있는 것만 쓴다."""
import json,os,re,sys,time,urllib.parse,urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import datetime,timedelta,timezone
from pathlib import Path

OUT=Path('app/facts/show');SEEN=Path('auto/media/show_seen.json')
GENRE={'AAAA':'연극','GGGA':'뮤지컬','CCCD':'콘서트'}
DAYS='일월화수목금토'
ASK=700        # 하루에 자세히 묻는 수. 공식 안내에 하루 한도가 숫자로 적혀 있지 않아 스스로 줄여 둔다
LONG=15*60     # 묻는 데 쓰는 시간(초). 넘으면 거기까지 받은 것을 쓰고 나머지는 다음 날 잇는다
AGAIN=5        # 며칠마다 다시 물어 바뀐 시각을 받는지
SRC='(재)예술경영지원센터 공연예술통합전산망(www.kopis.or.kr)'

def txt(x,k):return re.sub(r'\s+',' ',(x.findtext(k) or '')).strip()

def times(s):
    """'화요일 ~ 금요일(20:00), 토요일(14:00,18:00), HOL(14:00)'을 [일..토, 공휴일] 여덟 칸의 분으로. 읽지 못한 글이 섞이면 None."""
    T=[[] for _ in range(8)];rest=re.sub(r'\s+','',s or '');any_=False
    for m in re.finditer(r'((?:[일월화수목금토]요일|HOL)(?:[~,]?(?:[일월화수목금토]요일|HOL))*)\(([\d:,]+)\)',rest):
        H=[]
        for t in m[2].split(','):
            q=re.fullmatch(r'(\d{1,2}):(\d\d)',t)
            if not q or not(8<=int(q[1])<=23 and int(q[2])<60):return None
            H.append(int(q[1])*60+int(q[2]))
        for part in re.findall(r'(?:[일월화수목금토]요일|HOL)(?:~(?:[일월화수목금토]요일|HOL))?',m[1]):
            a,_,b=part.partition('~');i=7 if a=='HOL' else DAYS.index(a[0]);D=[i]
            if b:
                if a=='HOL' or b=='HOL':return None
                j=DAYS.index(b[0]);
                while i!=j:i=(i+1)%7;D.append(i)
            for d in D:T[d]=sorted(set(T[d]+H))
        any_=True
    left=re.sub(r'((?:[일월화수목금토]요일|HOL)(?:[~,]?(?:[일월화수목금토]요일|HOL))*)\(([\d:,]+)\)','',rest)
    return T if any_ and not left.strip(',') else None

def mins(s):
    m=re.search(r'(?:(\d+)\s*시간)?\s*(?:(\d+)\s*분)?',s or '');v=int(m[1] or 0)*60+int(m[2] or 0) if m else 0
    return v if 40<=v<=240 else 0

def won(s):
    """[가장 싼 값, 가장 비싼 값]. 무료는 [0, 0], 모르면 None."""
    if re.search('무료',s or '') and not re.search(r'\d,?\d{3}원',s):return [0,0]
    V=[int(v.replace(',','')) for v in re.findall(r'(\d{1,3}(?:,\d{3})+|\d{4,6})\s*원',s or '')]
    V=[v for v in V if 1000<=v<=500000];return [min(V),max(V)] if V else None

def day(s):
    m=re.fullmatch(r'(20\d\d)[.-]?(\d\d)[.-]?(\d\d)',(s or '').strip());return '-'.join(m.groups()) if m else ''

def hall(s):
    # '블루스퀘어 (구. 블루스퀘어(신한카드홀))'처럼 괄호 안에 괄호가 있는 이름은 맨 앞 이름만 남긴다.
    return re.sub(r'\s+',' ',(s or '').split('(')[0].rstrip(' )')).strip()

def show(x,kind):
    """자세한 줄 하나를 [번호, 이름, 갈래, 공연장, 시작일, 끝일, 여덟 칸 시각, 분, 싼 값, 비싼 값]으로. 못 쓰면 까닭."""
    n=re.sub(r'\s*\[[^\]]*\]\s*$','',txt(x,'prfnm'));age=txt(x,'prfage')
    if not re.fullmatch(r'PF\d+',txt(x,'mt20id')) or not 1<len(n)<=60:return '이름 없음'
    if txt(x,'child')=='Y' or re.search(r'어린이|유아|키즈|아기|베이비|핑크퐁|뽀로로|캐리|타요|번개맨|신비아파트',n):return '어린이 공연'
    if re.search(r'만?\s*(18|19)\s*세',age):return '어른만 보는 공연'
    if txt(x,'prfstate')=='공연완료':return '끝남'
    a,b=day(txt(x,'prfpdfrom')),day(txt(x,'prfpdto'));T=times(txt(x,'dtguidance'));L=mins(txt(x,'prfruntime'))
    if not a or not b:return '날짜 없음'
    if not T:return '시각을 읽지 못함'
    if not L:return '걸리는 시간 없음'
    w=won(txt(x,'pcseguidance'))
    return [txt(x,'mt20id'),n,kind,hall(txt(x,'fcltynm')),a,b,T,L,*(w or [None,None])]

def call(key,path,q=None):
    u=f'www.kopis.or.kr/openApi/restful/{path}?'+urllib.parse.urlencode(dict(service=key,**(q or {})));err=None
    for s in call.via:
        for _ in range(2):
            try:
                time.sleep(.15);r=ET.fromstring(urllib.request.urlopen(urllib.request.Request(f'{s}://{u}',headers={'User-Agent':'Mozilla/5.0'}),timeout=25).read());call.via=(s,);code=r.findtext('.//returncode')
                if code and code not in('00','0'):raise PermissionError('공식 답 '+code+' '+re.sub(re.escape(key),'(열쇠)',r.findtext('.//errmsg') or ''))
                return r
            except PermissionError:raise
            except Exception as e:err=type(e).__name__;time.sleep(1)
    raise ConnectionError(err)      # 주소에 열쇠가 들어 있어 원래 오류 글은 남기지 않는다
call.via=('https','http')

def tiles(L):
    out={}
    for x in L:out.setdefault(f'{int(x[-2]*10+1e-6)}_{int(x[-1]*10+1e-6)}',[]).append(x)
    return {k:sorted(v) for k,v in out.items()}

def main():
    key=os.environ.get('KOPIS_KEY','').strip()
    if not key:return print('공연: 인증키가 없어 건너뜀')
    now=datetime.now(timezone(timedelta(hours=9)));today=now.date().isoformat();end=now+timedelta(days=30)
    try:S=json.loads(SEEN.read_text())
    except (OSError,ValueError):S=dict(hall={},show={})
    ids={}
    for g,kind in GENRE.items():
        for p in range(1,16):
            R=call(key,'pblprfr',dict(stdate=now.strftime('%Y%m%d'),eddate=end.strftime('%Y%m%d'),cpage=p,rows=100,shcate=g)).findall('db')
            for x in R:ids[txt(x,'mt20id')]=kind
            if len(R)<100:break
    print('공연 수',len(ids),dict(Counter(ids.values())))
    if len(ids)<100:raise SystemExit('목록이 너무 적어 앞의 자료를 그대로 둠')
    rank={}
    for g in GENRE:
        try:
            for x in call(key,'boxoffice',dict(stdate=(now-timedelta(days=7)).strftime('%Y%m%d'),eddate=(now-timedelta(days=1)).strftime('%Y%m%d'),catecode=g)).findall('boxof'):
                if txt(x,'rnum').isdigit():rank[txt(x,'mt20id')]=int(txt(x,'rnum'))
        except (ConnectionError,PermissionError) as e:print('예매 순위는 이번에 못 받음',e)
    old=(now-timedelta(days=AGAIN)).date().isoformat();why=Counter();asked=0;until=time.monotonic()+LONG;seen={i:v for i,v in S['show'].items() if i in ids}
    # 처음 보는 공연부터, 그다음은 물은 지 오래된 차례로.
    for i in sorted(ids,key=lambda i:(i in seen,seen.get(i,{}).get('day',''),rank.get(i,999))):
        if i in seen and seen[i]['day']>old or asked>=ASK or time.monotonic()>until:continue
        asked+=1
        try:x=call(key,'pblprfr/'+i).find('db')
        except ConnectionError:why['답 없음']+=1;continue
        if x is None:continue
        r=show(x,ids[i]);h=txt(x,'mt10id')
        if asked<=3:print('예',txt(x,'prfnm'),'|',txt(x,'dtguidance'),'|',txt(x,'prfruntime'),'|',txt(x,'pcseguidance'),'|',r if isinstance(r,str) else r[6:])
        elif isinstance(r,str) and r=='시각을 읽지 못함' and why[r]<8:print(r,'|',txt(x,'dtguidance')[:200])
        if isinstance(r,list) and h not in S['hall']:
            try:v=call(key,'prfplc/'+h).find('db');S['hall'][h]=[round(float(txt(v,'la')),5),round(float(txt(v,'lo')),5)]
            except (ConnectionError,AttributeError,ValueError):r='자리 없음'
        seen[i]=dict(day=today,r=r,h=h)
    L=[]
    for i,v in seen.items():
        r=v['r']
        if isinstance(r,str):why[r]+=1;continue
        r[3]=hall(r[3])     # 이름을 다듬기 전에 받아 둔 줄
        at=S['hall'].get(v['h'])
        if not at or not(32<at[0]<39.5 and 124<at[1]<132):why['자리 없음']+=1;continue
        if r[5]>=today:L.append([*r,rank.get(i,0),*at])
    print('물어본 수',asked,'쓸 공연',len(L),'버림',why.most_common())
    if len(L)<30:raise SystemExit('쓸 공연이 너무 적어 앞의 자료를 그대로 둠')
    T=tiles(L);OUT.mkdir(parents=True,exist_ok=True)
    for k,v in T.items():(OUT/f'{k}.json').write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
    for f in OUT.glob('*_*.json'):
        if f.stem not in T:f.unlink()
    (OUT/'index.json').write_text(json.dumps(dict(asOf=today,total=len(L),till=(now-timedelta(days=1)).date().isoformat() if rank else '',cells=sorted(T),source=SRC),ensure_ascii=False)+'\n')
    SEEN.write_text(json.dumps(dict(hall=S['hall'],show=seen),ensure_ascii=False,separators=(',',':'))+'\n')

if __name__=='__main__':
    try:main()
    except (ConnectionError,PermissionError) as e:sys.exit(f'공연 자료를 받지 못해 앞의 자료를 그대로 둠: {e}')

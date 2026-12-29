"""행정안전부 공공서비스(혜택) 정보(data.go.kr 15113968)에서 개인과 가구가 신청하는 것만 모은다.
정부 전체 한 파일과 시도마다 한 파일로 나눈다. 고르는 일은 기기 안에서 하므로 나이와 사는 곳이 밖으로 나가지 않는다.
하나라도 어긋나면 앞의 자료를 그대로 둔다."""
import json,os,re,shutil,time,urllib.error,urllib.parse,urllib.request
from collections import Counter
from datetime import datetime,timedelta,timezone
from pathlib import Path

OUT=Path('app/facts/perks');KST=timezone(timedelta(hours=9))
API='https://api.odcloud.kr/api/gov24/v3/'
ROWS,MAX_CALLS=500,120
SIDO={'서울':'서울','부산':'부산','대구':'대구','인천':'인천','대전':'대전','울산':'울산','세종':'세종','경기':'경기','강원':'강원','충청북':'충북','충북':'충북','충청남':'충남','충남':'충남','전북':'전북','전라북':'전북','경상북':'경북','경북':'경북','경상남':'경남','경남':'경남','제주':'제주'}
# 2026년에 합친 전남광주통합특별시. 앱은 광주와 전남을 나눠 보이므로 구는 광주, 시와 군은 전남으로 둔다.
JN='전남광주통합특별시'
# 조건 번호 → 한 글자. 같은 묶음에서 하나만 맞으면 된다. 0322와 0410은 "가리지 않음"이다.
LIFE=dict(JA0301='p',JA0302='p',JA0303='b')
JOB=dict(JA0313='f',JA0314='f',JA0315='f',JA0316='f',JA0317='k',JA0318='k',JA0319='k',JA0320='u',JA0326='w',JA0327='j')
HOUSE=dict(JA0401='m',JA0402='n',JA0403='o',JA0404='1',JA0411='3',JA0412='h',JA0413='r',JA0414='x')
SPEC=dict(JA0328='d',JA0329='v',JA0330='s')
INCOME=('JA0201','JA0202','JA0203','JA0204','JA0205')

def ask(key,what,page,tries=4):
    q=dict(serviceKey=key,page=page,perPage=ROWS,returnType='JSON')
    for i in range(tries):
        try:
            with urllib.request.urlopen(API+what+'?'+urllib.parse.urlencode(q),timeout=40) as r:doc=json.loads(r.read());break
        # 오류 글에는 열쇠가 든 주소가 섞일 수 있어 번호와 종류만 남긴다.
        except urllib.error.HTTPError as e:
            if e.code in(401,403):raise PermissionError('활용신청이 필요하거나 아직 열리지 않음') from None
            why=str(e.code)
        except (OSError,ValueError) as e:why=type(e).__name__
        if i==tries-1:raise ConnectionError('혜택 자료 '+why)
        time.sleep(4*(i+1))
    try:return int(doc['totalCount']),list(doc['data'])
    except (KeyError,TypeError,ValueError):raise RuntimeError('혜택 자료 모양이 바뀜') from None

def pull(key,what,ask=ask):
    got,page,calls=[],1,0
    while True:
        calls+=1
        if calls>MAX_CALLS:raise RuntimeError('조회 횟수가 예상보다 많아 멈춤')
        total,rows=ask(key,what,page);got+=rows
        if len(got)>=total:return got
        if not rows:raise RuntimeError('혜택 자료가 중간에 끊김')
        page+=1

def tidy(s,n):
    t=re.sub(r'\s+',' ',re.sub(r'<[^>]*>',' ',str(s or ''))).strip(' -○●ㅇ•※')
    return t if len(t)<=n else t[:n-1].rstrip()+'…'

def place(org,kind):
    """(시도, 시군구). 정부 전체는 ('', ''), 지역을 알 수 없는 지방 기관은 None."""
    T=str(org or '').split();head=T[0] if T else ''
    if head==JN or head.startswith('전남광주'):
        if len(T)<2:return ('광주·전남','')
        return ('광주',T[1]) if T[1].endswith('구') else ('전남',T[1])
    if re.match(r'광주(광역시|시교육청)',head):return ('광주',T[1] if len(T)>1 else '')
    if re.match(r'(전라남도|전남)',head):return ('전남',T[1] if len(T)>1 else '')
    # "서울특별시"나 "경기도교육청"처럼 자치단체 이름으로 시작할 때만 지역으로 본다. "제주항공청" 같은 이름에 속지 않는다.
    for k,v in SIDO.items():
        if re.match(k+r'(특별시|광역시|특별자치시|특별자치도|도)',head):
            return (v,T[1] if len(T)>1 and re.search(r'[시군구]$',T[1]) else '')
    return None if re.search('지방|자치|시도|시군구|교육청',str(kind or '')) else ('','')

def years(c):
    def one(k):
        try:v=int(c.get(k))
        except (TypeError,ValueError):return None
        return v if 0<=v<=120 else None
    lo,hi=one('JA0110'),one('JA0111')
    if lo in(None,0) and (hi is None or hi>=99):return 0,0
    return lo or 0,hi if hi is not None and hi<99 else 0

def marks(c):
    on=lambda k:str(c.get(k) or '').strip().upper()=='Y'
    pick=lambda M:''.join(sorted({v for k,v in M.items() if on(k)}))
    return ['' if on('JA0322') else pick({**LIFE,**JOB,**SPEC}),'' if on('JA0410') else pick(HOUSE),''.join(str(i+1) for i,k in enumerate(INCOME) if on(k)) if not all(on(k) for k in INCOME) else '']

def row(x,c):
    """[번호, 이름, 한 줄, 대상, 내용, 기한, 시군구, 분야, 나이 시작, 나이 끝, 상황, 가구, 소득, 조회 수, 고친 날]과 시도. 쓰지 않을 것은 None."""
    sid,name=str(x.get('서비스ID') or ''),tidy(x.get('서비스명'),70)
    if not(re.fullmatch(r'[0-9A-Za-z]{6,20}',sid) and name):return None
    if not re.search('개인|가구',str(x.get('사용자구분') or '')):return None
    at=place(x.get('소관기관명'),x.get('소관기관유형'))
    if at is None:return None
    lo,hi=years(c);who,house,inc=marks(c)
    if who and set(who)<=set('f'):return None   # 농어업인만 받는 것
    if hi and hi<13:return None                 # 어린이 본인이 받는 것
    try:seen=max(0,int(x.get('조회수') or 0))
    except (TypeError,ValueError):seen=0
    day=re.sub(r'\D','',str(x.get('수정일시') or ''))[:8]
    return at[0],[sid,name,tidy(x.get('서비스목적요약'),90),tidy(x.get('지원대상'),170),tidy(x.get('지원내용'),170),tidy(x.get('신청기한'),60),at[1],tidy(x.get('서비스분야'),14),lo,hi,who,house,inc,seen,day]

def build(raw,cond):
    C={str(c.get('서비스ID')):c for c in cond if isinstance(c,dict)};D={};drop=0
    for x in raw:
        r=row(x,C.get(str(x.get('서비스ID')),{})) if isinstance(x,dict) else None
        if not r:drop+=1;continue
        for sd in r[0].split('·') if r[0] else ['']:D.setdefault(sd,{})[r[1][0]]=r[1]
    return {k:sorted(v.values(),key=lambda r:(-r[13],r[0])) for k,v in D.items()},drop

PAPER=re.compile(r'[\r\n]+|\|\||(?=[①-⑳])|(?<!\S)(?=(?:\d{1,2}[.)]|[-○●□▪ㆍ·※])\s)')
NOPAPER=re.compile(r'(해당\s*)?(사항\s*)?없음\.?|((신청인|신청자|본인)\s*)?(공통|추가|기본)?\s*(구비|제출|준비|필요|첨부|신청)\s*서류\s*:?')
def papers(s):
    """구비서류 글을 한 장씩 나눈다. 없으면 빈 줄. 서류 이름만 두고 사람 정보는 원래 없다."""
    L=[]
    for t in PAPER.split(re.sub(r'<[^>]*>','\n',str(s or ''))):
        t=re.sub(r'^\s*(?:\d{1,2}[.)]|[①-⑳]|[-○●□▪ㆍ·※ㅇ*])\s*','',re.sub(r'\s+',' ',t)).strip(' -,')
        if len(t)<2 or NOPAPER.fullmatch(t):continue
        t=t if len(t)<=80 else t[:79].rstrip()+'…'
        if t not in L:L.append(t)
    return L[:10]

def details(raw,D):
    """시도마다 {번호:[서류들, 신청 방법]}. 화면에 싣는 혜택 것만 둔다."""
    M={str(x.get('서비스ID')):[papers(x.get('구비서류')),tidy(re.sub(r'\|\|',', ',str(x.get('신청방법') or '')),120)] for x in raw if isinstance(x,dict)}
    return {k:{r[0]:M[r[0]] for r in v if any(M.get(r[0],()))} for k,v in D.items()}

# 날마다 앞의 자료와 견줘 새로 생긴 것(n), 기한·대상·내용이 바뀐 것(c), 끝난 것(x)만 보름 동안 남긴다.
KEEP,WATCH=15,((5,'기한'),(3,'대상'),(8,'나이'),(9,'나이'),(4,'내용'))
def read(out):
    D={}
    for f in out.glob('*.json'):
        if f.stem in('index','news'):continue
        try:D['' if f.stem=='정부' else f.stem]={r[0]:r for r in json.loads(f.read_text())}
        except (OSError,ValueError,TypeError,IndexError):pass
    return D

def news(old,D,past,today):
    flat=sum(map(len,old.values()));L=[]
    # 앞의 자료가 없거나 너무 다르면(자료 모양이 바뀐 날) 모두 새것처럼 보이지 않게 아무것도 알리지 않는다.
    if flat and set(old)==set(D):
        for sd,rows in D.items():
            O=old[sd];now={r[0] for r in rows}
            for r in rows:
                b=O.get(r[0])
                if b is None:L.append([today,'n',sd,r[0],''])
                else:
                    w=next((t for i,t in WATCH if re.sub(r'\s','',str(b[i]))!=re.sub(r'\s','',str(r[i]))),'')
                    if w:L.append([today,'c',sd,r[0],w])
            L+=[[today,'x',sd,k,''] for k in O if k not in now]
        if len(L)>max(40,flat*.1):print('::warning::한꺼번에 너무 많이 바뀌어 소식으로 남기지 않음:',len(L));L=[]
    cut=(datetime.fromisoformat(today)-timedelta(days=KEEP)).date().isoformat();had={(n[2],n[3]) for n in L}
    return L+[n for n in past if isinstance(n,list) and len(n)==5 and cut<n[0]<=today and (n[2],n[3]) not in had]

def load(f,none):
    try:return json.loads(f.read_text())
    except (OSError,ValueError):return none

def save(D,out=OUT,today=None,more=None):
    total=sum(map(len,D.values()));before=0
    try:before=json.loads((out/'index.json').read_text())['total']
    except (OSError,ValueError,KeyError):pass
    if total<max(1,before*.7) or not D.get(''):raise RuntimeError(f'혜택이 너무 적음({before} → {total})')
    today=today or datetime.now(KST).date().isoformat();fresh=news(read(out),D,load(out/'news.json',[]),today)
    tmp=out.with_name(out.name+'.tmp');shutil.rmtree(tmp,ignore_errors=True);tmp.mkdir(parents=True)
    # 한 줄에 하나씩 적어 날마다 바뀐 줄만 저장소에 쌓이게 한다.
    for k,L in D.items():(tmp/((k or '정부')+'.json')).write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in L)+'\n]\n')
    (tmp/'index.json').write_text(json.dumps(dict(asOf=today,total=total,files={k or '정부':len(v) for k,v in sorted(D.items())},source='행정안전부 대한민국 공공서비스(혜택) 정보',license='이용허락범위 제한 없음',url='https://www.data.go.kr/data/15113968/openapi.do'),ensure_ascii=False,separators=(',',':')))
    line=lambda L:'[\n'+',\n'.join(json.dumps(n,ensure_ascii=False,separators=(',',':')) for n in L)+'\n]\n'
    (tmp/'news.json').write_text(line(fresh) if fresh else '[]\n')
    # 서류와 신청 방법. 이번에 못 받으면 앞의 것을 그대로 둔다.
    if more:
        (tmp/'more').mkdir()
        for k,M in more.items():(tmp/'more'/((k or '정부')+'.json')).write_text('{\n'+',\n'.join(json.dumps(i)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for i,v in sorted(M.items()))+'\n}\n')
    elif (out/'more').is_dir():shutil.copytree(out/'more',tmp/'more')
    shutil.rmtree(out,ignore_errors=True);tmp.rename(out)
    return fresh

def main():
    key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
    if not key:return print('열쇠가 없어 건너뜀')
    try:raw,cond=pull(key,'serviceList'),pull(key,'supportConditions')
    except (PermissionError,ConnectionError) as e:return print('::warning::이번에는 받지 못함, 앞의 자료를 그대로 둠:',e)
    D,drop=build(raw,cond);more=None
    try:more=details(pull(key,'serviceDetail'),D)
    except (PermissionError,ConnectionError,RuntimeError) as e:print('::warning::서류와 신청 방법은 앞의 것을 그대로 둠:',e)
    fresh=save(D,more=more);print('소식',Counter(n[1] for n in fresh),'· 서류',{k or '정부':len(v) for k,v in (more or {}).items()})
    print('받은 것',len(raw),'· 조건',len(cond),'· 뺀 것',drop,'·',{k or '정부':len(v) for k,v in D.items()})
    print('기관 갈래',Counter(str(x.get('소관기관유형')) for x in raw).most_common(8));print('쓰는 사람',Counter(str(x.get('사용자구분')) for x in raw).most_common(8))
    print('지역을 모른 기관',Counter(str(x.get('소관기관명')) for x in raw if place(x.get('소관기관명'),x.get('소관기관유형')) is None).most_common(20))

if __name__=='__main__':main()

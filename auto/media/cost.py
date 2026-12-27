"""데이트 코스에 쓸 값과 시간. 두 가지만 모은다.
1. 착한가격업소(행정안전부, data.go.kr 3045247): 가게마다 차림과 값. 시군구마다 파일 하나.
2. 한국관광공사 소개정보(data.go.kr 15101578): 나들이 곳의 입장료, 여는 시간, 쉬는 요일, 관람 시간.
글에서 뜻이 하나로 정해지는 것만 숫자로 옮긴다. 여러 뜻이면 비워 두고, 화면은 "확인 필요"로 적는다."""
import csv,html,io,json,os,re,sys,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
sys.path[:0]=[str(Path(__file__).parent),str(Path(__file__).parents[1]/'facts')]
import tour

OUT=Path('app/facts/cost');PK='3045247';FREE='이용허락범위 제한 없음'
PLAY={'12':('usetime','restdate','usefee','spendtime'),'14':('usetimeculture','restdateculture','usefee','spendtime')}
MAX_ASK,KEEP,LIMIT=300,120,700   # 하루 무료 1,000번을 밥집(shop.py, 600번)과 나눠 묻는다. 한 곳은 120일마다 다시 본다. 한 번에 열두 분까지만.
WEEK='일월화수목금토';RULE=4   # 글을 읽는 규칙을 고치면 올린다. 덜 읽힌 곳만 다시 묻는다.
SKIP=re.compile(r'미용|이용|세탁|목욕|숙박|여관|모텔|사진|수선|컴퓨터|노래|당구|체육|헬스')
CAFE=re.compile(r'카페|커피|제과|다과|베이커리|찻집|다방');DRINK=re.compile(r'아메리카노|커피|라떼')
NOFOOD=re.compile(r'사진|꽃|이용료|입장권|대여|\d ?시간|커트|컷트|파마|염색|드라이')

def intro(key,i,kind,wait=12):
    """소개정보 한 곳. 없으면 {}, 이번에 못 받았으면 None. 오류 글에는 열쇠가 섞일 수 있어 적지 않는다."""
    q=dict(serviceKey=key,MobileOS='ETC',MobileApp='uriteo',_type='json',contentId=i,contentTypeId=kind)
    for n in range(2):
        try:
            with urllib.request.urlopen(tour.API.rsplit('/',1)[0]+'/detailIntro2?'+urllib.parse.urlencode(q),timeout=wait) as r:d=json.loads(r.read())['response']
            if d['header']['resultCode']!='0000':return None
            L=(d['body'].get('items') or {}).get('item') or [];L=L if isinstance(L,list) else [L]
            return L[0] if L else {}
        except urllib.error.HTTPError as e:
            if e.code in(401,403,429):return None
        except (OSError,ValueError,KeyError,TypeError,AttributeError):pass
        time.sleep(1)
    return None

def culture(key,ask=tour.ask):
    """문화시설 번호. 관광지와 묻는 칸 이름이 다르다."""
    out,page=set(),1
    while page<10:
        total,L=ask(key,'14',page);out|={int(x['contentid']) for x in L}
        if not L or page*tour.ROWS>=total:return out
        page+=1
    return out

def text(v):return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' / ',str(v or '')))).strip(' /')

def fee(v):
    """어른 한 사람 입장료. 무료면 0, 뜻이 하나로 정해지지 않으면 None."""
    t=re.split(r'\[? ?단체',text(v))[0] if re.match(r'\[ ?개인 ?\]',text(v)) else text(v)
    if not t:return None
    if '원' not in t:return 0 if re.match(r'(입장료 ?:? ?|관람료 ?:? ?|상설 ?전시 ?:? ?)?무료(?! ?(대상|관람일|입장일))',t) and not re.search(r'유료|별도|일부|특별전|기획전|상이|예외',t) else None
    if re.search(r'특별전|기획전|패키지|상이|변동|부터|~ ?[\d,]+ ?원',t):return None
    n={int(x.replace(',','')) for x in re.findall(r'(?:성인|어른|대인|일반) ?(?:\([^)]*\))?(?: ?개인)? ?:? ?([\d,]{3,7}) ?원',t)}
    return n.pop() if len(n)==1 and 500<=max(n)<=100000 else None

def spend(v):
    """관람 시간(분). '1시간 30분', '약 40분'. 폭으로 적힌 것은 비운다."""
    m=re.fullmatch(r'(?:약|평균|총)? ?(?:(\d)(?:시간)(?: ?(반))?)? ?(?:(\d{1,3}) ?분)? ?(?:내외|정도|소요|이내)*',text(v))
    if not m or not(m[1] or m[3]):return None
    n=int(m[1] or 0)*60+(30 if m[2] else 0)+int(m[3] or 0)
    return n if 15<=n<=240 else None

def days(t):
    """'화요일~토요일, 월요일' -> [1,2,3,4,5,6]"""
    D=set()
    for a,b in re.findall(r'([일월화수목금토])요일(?: ?[~\-] ?([일월화수목금토])요일)?',t):
        i=WEEK.index(a);D.add(i)
        while b and i!=WEEK.index(b):i=(i+1)%7;D.add(i)
    return D

TIME=r'(\d{1,2}):(\d\d) ?[~\-–∼] ?(\d{1,2}):(\d\d)'
def one(t):
    """때가 하나뿐인 글 -> [여는 분, 닫는 분, 마지막 입장 또는 None]. 아니면 None."""
    s=set(re.findall(TIME,t));day=lambda a,b:int(a)*60+int(b)
    if len(s)!=1 or re.search(r'야간|휴게|준비|점심|브레이크|상이',t):return None
    a,b,c,d=s.pop();a,b=day(a,b),day(c,d)
    if not 0<=a<b<=1440:return None
    m=re.search(r'(?:입장 ?마감|마지막 ?입장|매표 ?마감)[^\d]{0,6}(\d{1,2}):(\d\d)',t) or re.search(r'(\d{1,2}):(\d\d) ?입장 ?마감',t);q=re.search(r'(?:마감|종료|폐관|폐장) ?(\d{1,2}) ?(분|시간) ?전',t)
    if m:return [a,b,day(m[1],m[2])]
    if q:return [a,b,b-int(q[1])*(60 if q[2]=='시간' else 1)]
    return None if '마감' in t and ('입장' in t or '매표' in t) else [a,b,None]

SPAN=r'\d{1,2}월(?: ?[~\-] ?\d{1,2}월)?'
def months(t):
    """철마다 다른 글 -> {달: [여는 분, 닫는 분, 마지막 입장]}. 열두 달이 모두 하나씩 정해질 때만."""
    H=list(re.finditer(rf'{SPAN}(?: ?[/,] ?{SPAN})*',t));out={}
    if len(H)<2 or re.search(TIME,t[:H[0].start()]):return None
    for h,n in zip(H,H[1:]+[None]):
        v=one(t[h.end():n.start() if n else len(t)])
        if not v:return None
        for a,b in re.findall(r'(\d{1,2})월(?: ?[~\-] ?(\d{1,2})월)?',h[0]):
            i,e=int(a),int(b or a)
            if not(1<=i<=12 and 1<=e<=12):return None
            while True:
                if i in out:return None
                out[i]=v
                if i==e:break
                i=i%12+1
    return out if len(out)==12 else None

def hours(v,off):
    """{'h':[[여는 분, 닫는 분]],'last':…} 또는 철마다 {'m':[열두 달의 [여는 분, 닫는 분, 마지막 입장]]}, 거기에 'off':[쉬는 요일],'hol':1. 정해지지 않으면 None."""
    t,r=text(v),text(off);o={}
    if re.search(r'상시 ?(개방|이용)|24시간|연중 ?개방',t) and not re.search(r'\d{1,2}:\d\d',t):o['always']=1
    elif re.search(r'평일|주말|공휴일',t):return None
    elif (M:=re.search(SPAN,t) and months(t)):
        if re.search('요일',t):return None
        o['m']=[M[i] for i in range(1,13)]
    else:
        x=None if re.search(r'하절기|동절기|여름|겨울|\d월',t) else one(t)
        if not x:return None
        o['h']=[x[:2]]
        if x[2] is not None:o['last']=x[2]
    if re.match(r'(연중 ?무휴|없음)',r):o['off']=[]
    else:
        # '매주 월요일'만 요일로 읽는다. 첫째 주, 마지막 주처럼 달마다 다른 것은 비운다.
        if re.search(r'첫|둘째|셋째|넷째|마지막|격주|\d ?주|매월',r):return o if o.get('always') else None
        D=days(re.sub(r'\([^)]*\)|※.*','',r))
        if D and '매주' in r:o['off']=sorted(D)
        elif not r or D or '상이' in r or '참조' in r or '문의' in r:return o if o.get('always') else None
        else:o['off']=[]
        if re.search(r'1월 ?1일|설|추석|명절|공휴일|신정|성탄',r):o['hol']=1
    # 여는 요일을 적었으면 쉬는 요일과 합쳐 한 주가 꼭 맞아야 믿는다.
    if '요일' in t and not o.get('always') and (days(t)&set(o['off']) or len(days(t)|set(o['off']))!=7):return None
    return o

def shops(data):
    """시군구마다 [[이름, 주소, 갈래(food, cafe), [[차림, 값], …]], …]"""
    for enc in ('utf-8-sig','cp949'):
        try:t=data.decode(enc);break
        except UnicodeDecodeError:pass
    else:raise RuntimeError('착한가격업소 글자를 읽지 못함')
    R=list(csv.DictReader(io.StringIO(t)));out={};seen=set()
    if not R or not {'시도','시군','업종','업소명','주소','메뉴1','가격1'}<=set(R[0]):raise RuntimeError('착한가격업소 모양이 바뀜')
    for r in R:
        kind,name,addr=text(r['업종']),text(r['업소명']),text(r['주소'])
        if not name or not addr or SKIP.search(kind):continue
        M=[]
        for i in '1234':
            m=text(r.get('메뉴'+i));p=re.sub(r'[,원\s]','',str(r.get('가격'+i) or ''))
            # 단체 값이나 오타로 보이는 값은 버린다. 한 사람 차림으로 볼 수 있는 폭만 남긴다.
            if m and re.fullmatch(r'\d{4,5}',p) and 1000<=int(p)<=30000:M.append([m[:30],int(p)])
        k=(name,addr)
        if not M or k in seen or any(NOFOOD.search(m) for m,_ in M):continue
        seen.add(k);out.setdefault((text(r['시도'])+' '+text(r['시군'])).strip(),[]).append([name[:40],addr[:80],'cafe' if CAFE.search(kind) or DRINK.search(M[0][0]) else 'food',M])
    return out

# 네 궁. 관광공사 자료에 입장료가 비어 있어 궁능유적본부 안내를 옮겼다(2026-12-27 확인, 만 25~64세 개인).
# https://royal.khs.go.kr/ROYAL/contents/R703000000.do , https://royal.khs.go.kr/ROYAL/contents/R702000000.do
def seasons(win,mid,summer,feb):return [[540,*(win if m in(1,11,12) else feb if m==2 else summer if m in(6,7,8) else mid)] for m in range(1,13)]
PALACE={'경복궁':dict(fee=3000,open=dict(off=[2],hol=1,m=seasons((1020,960),(1080,1020),(1110,1050),(1020,960)))),
 '창덕궁':dict(fee=3000,open=dict(off=[1],hol=1,m=seasons((1050,990),(1080,1020),(1110,1050),(1080,1020)))),
 '덕수궁':dict(fee=1000,open=dict(off=[1],hol=1,h=[[540,1260]],last=1200)),'창경궁':dict(fee=1000,open=dict(off=[1],hol=1,h=[[540,1260]],last=1200))}
for k in ('창덕궁','덕수궁','창경궁'):PALACE[k]['free']=[3]   # 문화가 있는 날(매주 수요일)은 무료. 경복궁과 창덕궁 후원은 빠진다.
PALACE['창덕궁과 후원']=PALACE['창덕궁']   # 전각 값이다. 후원은 따로 5,000원이고 예약해야 한다.
# 종묘는 요일마다 해설을 따라 들어가는 방식이 달라 넣지 않았다.

def write(f,d):f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
def read(f,d):
    try:return json.loads(f.read_text())
    except (OSError,ValueError):return d

def good(today):
    import collect
    uddi=collect.newest(PK);old=read(OUT/'good'/'index.json',{})
    if old.get('edition')==uddi and old.get('rule')==RULE:return print('착한가격업소: 그대로')
    S=shops(collect.download(PK,uddi));n=sum(map(len,S.values()))
    if n<2000 or n<old.get('total',0)*.7:raise RuntimeError(f'착한가격업소가 너무 적음({n})')
    names={};day={v:k for k,v in collect.versions(PK).items()}.get(uddi,'')
    day=f'{day[:4]}-{day[4:6]}-{day[6:]}' if re.fullmatch(r'20\d{6}',day) else today
    for i,(k,L) in enumerate(sorted(S.items())):names[k]=i;write(OUT/'good'/f'{i}.json',L)
    for f in (OUT/'good').glob('[0-9]*.json'):
        if int(f.stem)>=len(S):f.unlink()
    write(OUT/'good'/'index.json',dict(asOf=day,gotOn=today,rule=RULE,edition=uddi,total=n,areas=names,source='행정안전부 착한가격업소 현황',license=FREE,url=f'https://www.data.go.kr/data/{PK}/fileData.do'))
    print('착한가격업소: 밥집과 카페',n,'· 시군구',len(S))

def play(key,today,halls=None,get=intro):
    """나들이 곳을 하루 몫만큼 묻고, 앞서 물은 것에 더한다. 서울, 경기, 인천을 먼저 본다."""
    D=read(OUT/'play.json',{'at':{}});at=D['at'];now=datetime.fromisoformat(today)
    todo=[r for f in sorted(tour.OUT.glob('*_*.json')) for r in json.loads(f.read_text()) if r[4]=='date']
    old=lambda i:9999 if i not in at or at[i][2:]!=[RULE] and not {'fee','open'}<=set(at[i][1]) else (now-datetime.fromisoformat(at[i][0])).days
    near=lambda r:0 if 37.42<r[2]<37.7 and 126.76<r[3]<127.19 else 1
    todo=sorted((r for r in todo if old(str(r[0]))>=KEEP),key=lambda r:(near(r),str(r[0]) in at,-old(str(r[0])),r[0]))[:MAX_ASK]
    if not todo:return print('나들이 곳: 새로 볼 곳이 없음')
    halls=culture(key) if halls is None else halls;t0=time.time();odd=[]
    def look(r):
        if time.time()-t0>LIMIT:return None
        k='14' if r[0] in halls else '12';x=get(key,r[0],k)
        if x is None:return None
        u,o,f,s=(x.get(c) for c in PLAY[k]);v={'show':1} if k=='14' else {}
        if (n:=fee(f)) is not None:v['fee']=n
        if (h:=hours(u,o)):v['open']=h
        if (m:=spend(s)):v['spend']=m
        v.update(PALACE.get(re.sub(r'\(.*?\)|\[.*?\]','',r[1]).strip(),{}))
        for name,raw,got in (('입장료',f,'fee'),('시간',str(u or '')+' | '+str(o or ''),'open'),('관람',s,'spend')):
            if text(raw).strip(' |') and got not in v:odd.append(name+': '+text(raw)[:110])
        return str(r[0]),[today,v,RULE]
    with ThreadPoolExecutor(8) as E:got=[g for g in E.map(look,todo) if g]
    if len(got)<len(todo)*.3:return print('::warning::관광공사에서 거의 받지 못해 앞의 자료를 그대로 둠:',len(got),'/',len(todo))
    at.update(got);V=[x[1] for x in at.values()]
    write(OUT/'play.json',dict(asOf=today,source='한국관광공사 국문 관광정보 서비스 소개정보',license=FREE,url='https://www.data.go.kr/data/15101578/openapi.do',at=at))
    print('나들이 곳: 이번',len(got),'· 모두',len(V),'· 입장료',sum('fee' in v for v in V),'(무료',sum(v.get('fee')==0 for v in V),') · 여는 시간',sum('open' in v for v in V),'· 관람 시간',sum('spend' in v for v in V))
    print('숫자로 못 옮긴 글',len(odd),*odd[::max(1,len(odd)//150)],sep='\n  ')

def main():
    today=datetime.now(tour.KST).date().isoformat()
    try:good(today)
    except Exception as e:print('::warning::착한가격업소를 받지 못함, 앞의 자료를 그대로 둠:',type(e).__name__,e)
    key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
    if key:
        try:play(key,today)
        except (PermissionError,ConnectionError) as e:print('::warning::',e)

if __name__=='__main__':main()

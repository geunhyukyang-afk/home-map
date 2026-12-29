"""바탕에 까는 식당과 카페. 행정안전부 지방행정 인허가 자료의 일반음식점과 휴게음식점에서 허가가 살아 있는 곳만 고른다.
이름, 업종, 자리, 주소만 옮긴다. 전화번호와 관리번호 같은 다른 칸은 쓰지 않는다. 0.02도 칸으로 잘게 나눠, 앱은 보고 있는 칸만 읽는다.
못 받거나 모양이 이상하면 앞서 만든 자료를 그대로 둔다."""
import collections,csv,io,json,math,os,re,sys,tempfile,urllib.request
from datetime import datetime,timedelta,timezone
from pathlib import Path
sys.path[:0]=[str(Path(__file__).parents[1]/'facts')]

OUT=Path('app/facts/eat');KST=timezone(timedelta(hours=9));FREE='이용허락범위 제한 없음'
STEP=2000   # 한 칸은 0.02도. 자리는 칸 모서리에서 0.00001도 단위로 적는다.
RULE=1      # 고르는 규칙을 고치면 올린다. 그때는 앞의 수와 견주지 않고 새로 만든다.
EVERY=6     # 며칠마다 새로 받을지. 자료는 날마다 바뀌지만 한 주에 한 번이면 넉넉하다.
FLOOR=600000
SRC={'general_restaurants':'15045016','rest_cafes':'15006730'}
NEED={'영업상태명','사업장명','업태구분명','도로명주소','지번주소','좌표정보(X)','좌표정보(Y)','인허가일자','데이터갱신시점'}
SHORT={'서울특별시':'서울','부산광역시':'부산','대구광역시':'대구','인천광역시':'인천','대전광역시':'대전','울산광역시':'울산','세종특별자치시':'세종','경기도':'경기','강원특별자치도':'강원','강원도':'강원',
 '충청북도':'충북','충청남도':'충남','전북특별자치도':'전북','전라북도':'전북','전남광주통합특별시':'전남광주','전라남도':'전남광주','광주광역시':'전남광주','경상북도':'경북','경상남도':'경남','제주특별자치도':'제주'}

# 업태 -> 앱의 갈래 한 글자(app/shop-base.js의 KIND와 같아야 한다)
KIND={'한식':'h','식육(숯불구이)':'h','횟집':'h','탕류(보신용)':'h','냉면집':'h','복어취급':'h','중국식':'c','일식':'j','분식':'b','김밥(도시락)':'b','경양식':'w','패밀리레스트랑':'w',
 '호프/통닭':'s','정종/대포집/소주방':'s','감성주점':'s','라이브카페':'s','통닭(치킨)':'k','패스트푸드':'f','뷔페식':'n','외국음식전문점(인도,태국등)':'g',
 '까페':'a','커피숍':'a','다방':'a','떡카페':'a','전통찻집':'t','아이스크림':'d','과자점':'d'}
# 가게 자리가 없거나 음식점이 아닌 업태
OUTKIND={'편의점','푸드트럭','이동조리','출장조리','키즈카페','단란주점'}
CAFE=re.compile(r'카페|까페|커피|coffee|cafe|caf[eé]|로스터|에스프레소|스타벅스|투썸|이디야|할리스|파스쿠찌|엔제리너스|빽다방|컴포즈|메가엠지씨|메가MGC|더벤티|매머드|폴바셋|커피빈|공차|디저트|찻집|티하우스',re.I)
NOTCAFE=re.compile(r'라이브|호프|주점|포차|치킨|식당|레스토랑|갈비|밥|죽|국수|파스타|피자|버거|스시|냉면|곱창')
SWEET=re.compile(r'배스킨|베스킨|아이스크림|젤라[또토]|요거트|와플|도넛|도너츠|던킨|크로플|붕어빵|호두과자|탕후루|파리바게|뚜레쥬르|파리크라상|베이커리|제과|빵집')
CHICK=re.compile(r'치킨|통닭|닭강정|비비큐|bbq|비에이치씨|bhc|교촌|굽네|처갓집|페리카나|멕시카나',re.I)
# 손님이 따로 찾아갈 수 없는 구내식당, 음식을 파는 허가만 받은 다른 업종
SHUT=re.compile(r'구내식당|구내매점|직원식당|직원 ?휴게|교직원|사내식당|학생식당|기숙사|생활관|함바|현장식당|급식|단체급식|케이터링|출장(?:뷔페|부페|요리)|푸드 ?트럭|(?:초등|중|고등|대)학교$|부대식당|장병식당|교도소|구치소')
OTHER=re.compile(r'(?:pc|피씨|피시|피쎈?) ?(?:방|존|카페|클럽|까페|zone|cafe)|스터디 ?(?:카페|센터|룸)|독서실|스크린 ?(?:골프|야구|파크)|골프 ?(?:존|연습|아카데미|클럽|스튜디오)|당구|볼링|홀덤|노래(?:방|연습|타운|클럽|장)|코인노래|키즈 ?(?:카페|파크|랜드|풀)|키즈까페|만화 ?(?:카페|까페|방)|보드 ?게임|방탈출|룸 ?카페|찜질|사우나|목욕|모텔|장례식장|낚시|편의점|세븐일레븐|이마트24|이마트 ?24|미니스톱|gs ?25|지에스 ?25|(?:^|[^a-z])cu(?:[^a-z]|$)|씨유|스토리웨이|자판기|주유소|약국|세차|헬스|휘트니스|피트니스|필라테스|수영장|당구클럽',re.I)

def tidy(t):return re.sub(r'\s+',' ',(t or '').replace('�','')).strip()
def shopname(t):
    n=tidy(re.sub(r'\(주\)|㈜|\(유\)|\(재\)|\(사\)|주식회사|유한회사',' ',t or '')).strip(' .,·-_')
    return n[:40]
def plain(n):return re.sub(r'[^0-9a-z가-힣]','',re.sub(r'\([^)]*\)','',n.lower()))
def kind(biz,name):
    """갈래 한 글자, 빼야 하면 None."""
    if biz in OUTKIND:return None
    k=KIND.get(biz,'e')
    if k in 'at':return k
    # 업태가 한식이나 기타로 적힌 카페가 많다. 이름에 카페라고 적었으면 카페로 본다.
    # 업태가 '기타'이거나 넓게 적힌 곳은 이름에 적힌 것으로 좁힌다.
    if k in 'ef' and SWEET.search(name):return 'd'
    if k in 'es' and CHICK.search(name):return 'k'
    if k in 'hewbfg' and CAFE.search(name) and not NOTCAFE.search(name):return 'a'
    return k
def why(biz,name):
    """빼는 까닭. 남길 곳이면 ''."""
    if biz in OUTKIND:return '업태 '+biz
    if len(plain(name))<1 or name.isdigit():return '이름 없음'
    if SHUT.search(name):return '구내식당'
    if OTHER.search(name):return '다른 업종'
    return ''

def split(addr):
    """'경기도 성남시 수정구 산성대로 123, 1층 (신흥동)' -> ('경기 성남시 수정구','산성대로','123'). 못 읽으면 None."""
    w=tidy(re.sub(r'\(.*','',addr or '').split(',')[0]).split(' ')
    if len(w)<3 or w[0] not in SHORT:return None
    i=1
    if SHORT[w[0]]!='세종':
        if not re.search(r'[시군구]$',w[1]):return None
        i=2
        if w[1].endswith('시') and re.search(r'구$',w[2]) and len(w)>3:i=3
    rest=w[i:];no=next((j for j,t in enumerate(rest) if j and re.match(r'(?:산|지하)?\d+(?:-\d+)?',t)),0)
    if not no:return None
    n=rest[no]
    # '지하 123', '산 12'처럼 띄어 쓴 번호
    return ' '.join([SHORT[w[0]]]+w[1:i]),' '.join(rest[:no]),re.match(r'(?:산|지하)?\d+(?:-\d+)?',n)[0]
def metres(a,b):return math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*math.cos(math.radians((a[0]+b[0])/2)))

def number(v):
    try:return float(v)
    except (TypeError,ValueError):return 0
def turner():
    from pyproj import Transformer
    # 앱의 다른 수집(auto/facts/near.py)과 같은 옛 지도 좌표
    return Transformer.from_crs('+proj=tmerc +lat_0=38 +lon_0=127.0028902777778 +k=1 +x_0=200000 +y_0=500000 +ellps=bessel +units=m +towgs84=-145.907,505.034,685.756,-1.162,2.347,1.592,6.342',4326,always_xy=True)

def read(path):
    """[(이름, 업태, 허가일, (시군구, 길, 번호), x, y, 동네)], 문 닫은 곳까지 모은 주소 자리표, 가장 늦은 갱신일, 셈"""
    with open(path,'rb') as f:enc='utf-8-sig' if f.read(3)==b'\xef\xbb\xbf' else 'cp949'
    out=[];lots={};n=collections.Counter();last=''
    with open(path,encoding=enc,errors='replace',newline='') as f:
        R=csv.DictReader(f)
        if not NEED<=set(R.fieldnames or ()):raise RuntimeError('자료의 칸이 바뀜')
        for r in R:
            n['전체']+=1;x,y=number(r['좌표정보(X)']),number(r['좌표정보(Y)']);a=split(r['도로명주소']) or split(r['지번주소'])
            if a and x and y:lots.setdefault(a,(x,y))
            last=max(last,r['데이터갱신시점'][:10])
            if not r['영업상태명'].startswith('영업'):continue
            n['영업']+=1;name=shopname(r['사업장명']);biz=tidy(r['업태구분명']);w=why(biz,name)
            if w:n['뺌 '+w]+=1;continue
            if not a:n['뺌 주소를 못 읽음']+=1;continue
            t=tidy(r['지번주소']).split(' ');town=' '.join(t[:next((i+1 for i,v in enumerate(t) if i>1 and re.search(r'[동읍면가리로]$',v)),3)])
            out.append((name,biz,r['인허가일자'],a,x,y,town))
    return out,lots,last,n

def settle(rows,lots,n,turn):
    """자리를 정한다. 좌표가 비었으면 같은 주소의 다른 허가에서 얻고, 동네에서 터무니없이 먼 좌표는 버린다."""
    at=[]
    for r in rows:
        x,y=r[4],r[5]
        if not (x and y):
            p=lots.get(r[3])
            if not p:n['뺌 좌표 없음']+=1;continue
            x,y=p;n['같은 주소로 자리 찾음']+=1
        at.append((r,x,y))
    lng,lat=turn.transform([p[1] for p in at],[p[2] for p in at]);towns=collections.defaultdict(list)
    for (r,_,_),a,b in zip(at,lat,lng):towns[r[6]].append((a,b))
    mid={t:(sorted(p[0] for p in L)[len(L)//2],sorted(p[1] for p in L)[len(L)//2]) for t,L in towns.items()}
    good=[]
    for (r,_,_),a,b in zip(at,lat,lng):
        if not (33<a<39 and 124.5<b<132) or len(towns[r[6]])>4 and metres((a,b),mid[r[6]])>20000:n['뺌 자리가 주소와 다름']+=1;continue
        good.append((r[0],r[1],r[2],r[3],a,b))
    return good

def once(rows,n):
    """허가를 두 번 받은 같은 가게를 하나로: 이름이 같고 주소가 같거나 60m 안. 늦게 받은 허가를 남긴다."""
    by=collections.defaultdict(list)
    for r in sorted(rows,key=lambda r:(r[2],r[0]),reverse=True):
        L=by[plain(r[0])]
        i=next((i for i,o in enumerate(L) if r[3]==o[3] or metres(r[4:6],o[4:6])<60),None)
        if i is not None:
            n['두 번 받은 허가']+=1
            if kind(L[i][1],L[i][0])=='e':L[i]=(*L[i][:1],r[1],*L[i][2:])   # 음식 종류는 적힌 쪽을 쓴다
            continue
        L.append(r)
    return [r for L in by.values() for r in L]

def tiles(rows,n):
    """{'1870_6350': {시군구: {길: [[이름, 북, 동, 갈래, 번호], …]}}}"""
    out={}
    for name,biz,_,(gu,street,no),a,b in sorted(rows,key=lambda r:(r[3],r[0],r[4],r[5])):
        y,x=round(a*1e5),round(b*1e5);k=kind(biz,name);n['카페' if k in 'at' else '식당']+=1
        out.setdefault(f'{y//STEP}_{x//STEP}',{}).setdefault(gu,{}).setdefault(street,[]).append([name,y%STEP,x%STEP,k,no])
    return out

def write(cells,index):
    OUT.mkdir(parents=True,exist_ok=True);new={k+'.json':json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in cells.items()}
    for f in OUT.glob('*_*.json'):
        if f.name not in new:f.unlink()
    for k,t in new.items():
        f=OUT/k
        if not f.exists() or f.read_text()!=t:f.write_text(t)
    rows=collections.defaultdict(list)
    for k in cells:y,x=k.split('_');rows[y].append(int(x))
    index['cells']={y:sorted(v) for y,v in sorted(rows.items())}
    (OUT/'index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')))

def download(slug,path):
    import collect
    if FREE not in collect.get(f'{collect.PORTAL}/data/{SRC[slug]}/fileData.do').decode('utf-8','replace'):raise RuntimeError('이용 조건이 바뀜, 다시 확인할 것')
    page=f'https://file.localdata.go.kr/file/{slug}/info'
    for url in (page,page.replace('/file/'+slug,'/file/download/'+slug)):
        with collect.opener.open(urllib.request.Request(url,headers={'Referer':page,'Accept':'text/html,*/*'}),timeout=120) as r,open(path,'wb') as f:
            size=int(r.headers.get('Content-Length') or 0)
            while part:=r.read(1<<20):f.write(part)
    if size and os.path.getsize(path)!=size:raise RuntimeError('받다가 끊김')
    return path

def main():
    today=datetime.now(KST).date().isoformat();only=os.getenv('EAT_ONLY','').strip()
    try:old=json.loads((OUT/'index.json').read_text())
    except (OSError,ValueError):old={}
    if os.getenv('EAT_NOW')!='true' and old.get('rule')==RULE and old.get('only','')==only and (datetime.fromisoformat(today)-datetime.fromisoformat(old['gotOn'])).days<EVERY:return print('식당 바탕: 아직 새로 받을 때가 아님',old['gotOn'])
    rows=[];lots={};n=collections.Counter();last=''
    with tempfile.TemporaryDirectory() as d:
        for slug in SRC:
            kept=os.getenv('EAT_DIR','')+'/'+slug+'.csv'   # 시험할 때 받아 둔 파일
            r,p,l,c=read(kept if os.path.exists(kept) else download(slug,d+'/'+slug+'.csv'));print(slug,dict(c),l,flush=True)
            rows+=r;n+=c;last=max(last,l)
            for k,v in p.items():lots.setdefault(k,v)
    if only:rows=[r for r in rows if only in r[3][0]]
    rows=once(settle(rows,lots,n,turner()),n);total=len(rows)
    if not only and total<FLOOR or old.get('rule')==RULE and old.get('only','')==only and total<old['total']*.9:raise RuntimeError(f'가게가 너무 적음({total})')
    cells=tiles(rows,n)
    write(cells,dict(asOf=min(last,today),gotOn=today,rule=RULE,**({'only':only} if only else {}),total=total,food=n['식당'],cafe=n['카페'],source='행정안전부 지방행정 인허가 자료(일반음식점, 휴게음식점)',license=FREE,url=f'https://www.data.go.kr/data/{SRC["general_restaurants"]}/fileData.do'))
    print('식당 바탕',total,'칸',len(cells),dict(n))
    size=sorted((f.stat().st_size,f.name) for f in OUT.glob('*_*.json'));print('크기',sum(s for s,_ in size),'가장 큰 칸',size[-5:],'가운데',size[len(size)//2])
    if only:
        import random
        random.seed(1);print('보기',*random.sample([(r[0],r[1],kind(r[1],r[0]),r[3]) for r in rows],min(150,total)),sep='\n  ')

if __name__=='__main__':
    try:main()
    except Exception as e:print('::warning::식당 바탕을 새로 만들지 못함, 앞의 자료를 그대로 둠:',type(e).__name__,e);sys.exit(1 if os.getenv('EAT_ONLY') else 0)

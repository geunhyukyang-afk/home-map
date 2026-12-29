"""Places around a home: hospitals, pharmacies, shops, bus stops, parks. Cut into small squares so the app reads only
the squares around the home it shows."""
import collections,csv,io,re,zipfile
if __package__:from . import spots
else:import spots

STEP=5000  # a square is 0.05 degrees; positions are kept in 1/100000 degree from its corner
CLINIC={'상급종합':'h','종합병원':'h','병원':'h','의원':'d','보건소':'d','보건지소':'d','보건진료소':'d','보건의료원':'d','치과의원':'t','치과병원':'t','한의원':'o','한방병원':'o'}
MART=re.compile('마트|슈퍼|수퍼|마켓|익스프레스|프레시|에브리데이|노브랜드|하나로|홈플러스|코스트코|트레이더스')
NOT=re.compile('도서|문화비|복지점?$|정육|코너|TOPTEN|탑텐|키즈|아이스|편의점|이마트24|GS25|지에스25|씨유|세븐일레븐|미니스톱|약국|안경|휴게|카페|폐|상품권|수산|의류|주차|임대|태양광|건강|완구|문구|펫|애견|자판기|무인|스마트|온라인|뷰티|화장품|주류|와인|타워|배송|물류')

# The licence list still calls these open, but every 홈플러스 store stopped trading on 27 November 2026 (비즈워치 2026-12-22,
# 스트레이트뉴스 2026-12). 홈플러스 익스프레스 was sold apart and stays. Take this out, and raise RULE, when the stores open again.
SHUT=re.compile(r'홈플러스(?!.*(?:익스프레스|익프스레스|express))',re.I)

def number(v):
    try:return float(v)
    except (TypeError,ValueError):return 0
def table(data):
    text=data.decode('utf-8-sig') if data[:3]==b'\xef\xbb\xbf' else data.decode('cp949','replace')
    return csv.DictReader(io.StringIO(text))
def tidy(name):return re.sub(r'\s+',' ',(name or '').replace('�','')).strip()

def clinics(path):
    """[(kind, name, lat, lon, extra)] from the health insurance review service. extra: 1 for a clinic with a children's doctor."""
    with zipfile.ZipFile(path) as z:
        part={}
        for i in z.infolist():
            n=i.filename if i.flag_bits&0x800 else i.filename.encode('cp437').decode('cp949','replace')
            for key in ('병원정보서비스','약국정보서비스','진료과목정보'):
                if key in n:part[key]=z.read(i)
    kids={r['암호화요양기호'] for r in table(part['진료과목정보']) if r['진료과목코드명']=='소아청소년과' and number(r['과목별 전문의수'])>0}
    out=[]
    for r in table(part['병원정보서비스']):
        k=CLINIC.get(r['종별코드명'])
        if k:out.append((k,clinic(tidy(r['요양기관명'])),number(r['좌표(Y)']),number(r['좌표(X)']),1 if r['암호화요양기호'] in kids and k in 'hd' else 0,r['주소']))
        if r['종별코드명'] in ('상급종합','종합병원'):out.append(('종합병원',)+out[-1][1:])
    out+=[('p',tidy(r['요양기관명']),number(r['좌표(Y)']),number(r['좌표(X)']),0,r['주소']) for r in table(part['약국정보서비스'])]
    return out

RULE=2  # raise when what is kept changes, so the same editions are sorted again
# Stops no bus halts at, names made up for tests and places that are only planned. The app leaves the same names out
# (GHOST in app/home-facts.js), so the two must be changed together.
GHOST={'b':re.compile(r'미정차|\((?:미)?경유\)$|\(가상[^)]*\)|^가상정류장|^임시노선$|test|테스트|\(예정\)|^명칭예정지$|\(가칭\)',re.I),
    'k':re.compile(r'\(가칭\)|^임시소공원\d*$|^예정$')}
def real(kind,name):return bool(name) and not GHOST[kind].search(name)

def buses(data):
    return [('b',tidy(r['정류장명']),number(r['위도']),number(r['경도']),0,'') for r in table(data) if real('b',tidy(r['정류장명']))]

def parks(rows):
    return [('k',tidy(r['PARK_NM']),number(r['LATITUDE']),number(r['LONGITUDE']),0,r['LNMADR'] or r['RDNMADR'])
        for r in rows if '묘지' not in r['PARK_SE'] and real('k',tidy(r['PARK_NM']))]

def kinders(table):
    """([('y', name, lat, lon, 1 when national or public, address)], how many were left out) from the kindergarten disclosure.
    One without a position, or without a single child this term, is left out."""
    at={h:i for i,h in enumerate(table['header'])};kids=[i for h,i in at.items() if h.endswith('원아수')]
    if not kids or any(k not in at for k in ('유치원명','설립유형','주소','위도','경도')):raise ValueError('kindergarten columns changed')
    out=[];left=0
    for r in table['body']:
        name=tidy(r[at['유치원명']]);a,b=number(r[at['위도']]),number(r[at['경도']])
        if name and a and b and sum(number(r[i]) for i in kids)>0:out.append(('y',name,a,b,1 if r[at['설립유형']][:2] in ('국립','공립') else 0,tidy(r[at['주소']])))
        else:left+=1
    return out,left

def clinic(name):
    """'(의)서일의료재단기장병원' -> '기장병원'"""
    n=re.sub(r'^\((?:의|재|학|사|복|주|유)[^)]*\)\s*|^(?:의료|재단|사회복지|학교)법인\s*','',name)
    return re.sub(r'^\S*?의료재단\s*(?=\S{3,})','',n).strip() or name

STUDY={'입시·교과학원':'a','외국어학원':'a','음악학원':'s','미술학원':'s','태권도/무술학원':'s'}
def shop(r):
    """A supermarket, convenience store or children's academy of the shop list, or None."""
    small=r['상권업종소분류명'];name=tidy(r['상호명']);full=tidy(name+(' '+r['지점명'] if r['지점명'] and r['지점명'] not in name else ''))
    if small=='편의점':return 'c',full
    if small in STUDY and name and '업소명없음' not in name:return STUDY[small],full
    if small in ('슈퍼마켓','그 외 기타 종합 소매업') and MART.search(name) and not NOT.search(full) and not SHUT.search(full):return 'm',full

def shops(path):
    out=[]
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            if not i.filename.lower().endswith('.csv'):continue
            with z.open(i) as f:
                for r in csv.DictReader(io.TextIOWrapper(f,'utf-8-sig')):
                    if s:=shop(r):out.append((*s,number(r['위도']),number(r['경도']),0,''))
    return out

BIG={'대형마트':'대형마트','백화점':'백화점','쇼핑센터':'쇼핑몰','복합쇼핑몰':'쇼핑몰'}
def stores(data):
    """Open large stores from the licence list. Its positions use the old Bessel grid."""
    from pyproj import Transformer
    turn=Transformer.from_crs('+proj=tmerc +lat_0=38 +lon_0=127.0028902777778 +k=1 +x_0=200000 +y_0=500000 +ellps=bessel +units=m +towgs84=-145.907,505.034,685.756,-1.162,2.347,1.592,6.342',4326,always_xy=True)
    out=[]
    for r in table(data):
        name=tidy(re.sub(r'\(주\)|㈜|주식회사','',r['사업장명']));k=BIG.get(r['업태구분명'])
        if not k or '영업' not in r['영업상태명'] or r['점포구분명']=='준대규모점포' or re.search('에브리데이|익스프레스|익프스레스|슈퍼',name) or SHUT.search(name):continue
        x,y=number(r['좌표정보(X)']),number(r['좌표정보(Y)'])
        if x and y:
            b,a=turn.transform(x,y);out.append((k,name,a,b,0,r['지번주소'] or r['도로명주소']))
    return out

def shut(data):
    """How many large stores of the licence list are left out on purpose, so the drop is not taken for a broken file."""
    return sum(1 for r in table(data) if BIG.get(r['업태구분명']) and '영업' in r['영업상태명'] and SHUT.search(r['사업장명'] or ''))

def big(items):
    """[[name, lat, lon, kind], …]: few enough for one file, and worth a longer way."""
    out=[]
    for k,n,a,b,*_ in sorted(items):
        if not any(k==o[3] and spots.metres((a,b),o[1:3])<150 for o in out):out.append([n,round(a,5),round(b,5),k])
    return out

def placed(items,lots,places):
    """Leaves out positions that are not in the district their own address names. lots: [(district, lat, lon)]"""
    grid=collections.defaultdict(set)
    for c,a,b in lots:grid[round(a,2),round(b,2)].add(c)
    known={};good=[];left=collections.Counter()
    for it in items:
        k,n,a,b,_,address=it
        if not (33<a<39 and 124.5<b<131.9):left[k]+=1;continue
        if address:
            head=' '.join(address.split()[:3])
            if head not in known:known[head]=set(places.districts(head))
            x,y=round(a,2),round(b,2);around=set().union(*(grid.get((round(x+i/100,2),round(y+j/100,2)),()) for i in range(-2,3) for j in range(-2,3)))
            if known[head] and around and not known[head]&around:left[k]+=1;continue
        good.append(it)
    return good,left

def close(items,lots,places):
    """Keeps a place when homes of the district its address names stand within about 30 km, or when that cannot be told.
    Looser than placed(): in the countryside the homes next door can belong to the next county. lots: [(district, lat, lon)]"""
    cells=collections.defaultdict(set)
    for c,a,b in lots:cells[c].add((round(a*10),round(b*10)))
    known={};good=[];left=0
    for it in items:
        _,_,a,b,_,address=it
        if not (33<a<39 and 124.5<b<131.9):left+=1;continue
        head=' '.join(address.split()[:3])
        if head not in known:known[head]=set().union(*(cells.get(c,()) for c in places.districts(head)))
        x,y=round(a*10),round(b*10)
        if known[head] and not any((x+i,y+j) in known[head] for i in range(-2,3) for j in range(-2,3)):left+=1;continue
        good.append(it)
    return good,left

def squares(items):
    """{'751_2540': {kind: [[name, north, east(, extra)], …]}}. The same name within 40 m is one place."""
    out=collections.defaultdict(lambda:collections.defaultdict(list));seen=collections.defaultdict(list);n=collections.Counter()
    for k,name,a,b,extra,_ in sorted(items,key=lambda i:(i[0],i[1],i[2],i[3])):
        if any(spots.metres(p,(a,b))<40 for p in seen[k,name]):continue
        seen[k,name].append((a,b));y,x=round(a*1e5),round(b*1e5);n[k]+=1
        out[f'{y//STEP}_{x//STEP}'][k].append([name,y%STEP,x%STEP]+([extra] if extra else []))
    return out,n

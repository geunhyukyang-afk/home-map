"""Places around a home: hospitals, pharmacies, shops, bus stops, parks. Cut into small squares so the app reads only
the squares around the home it shows."""
import collections,csv,io,re,zipfile
if __package__:from . import spots
else:import spots

STEP=5000  # a square is 0.05 degrees; positions are kept in 1/100000 degree from its corner
CLINIC={'상급종합':'h','종합병원':'h','병원':'h','의원':'d','보건소':'d','보건지소':'d','보건진료소':'d','보건의료원':'d','치과의원':'t','치과병원':'t','한의원':'o','한방병원':'o'}
MART=re.compile('마트|슈퍼|수퍼|마켓|익스프레스|프레시|에브리데이|노브랜드|하나로|홈플러스|코스트코|트레이더스')
NOT=re.compile('도서|문화비|복지점?$|정육|코너|TOPTEN|탑텐|키즈|아이스|편의점|이마트24|GS25|지에스25|씨유|세븐일레븐|미니스톱|약국|안경|휴게|카페|폐|상품권|수산|의류|주차|임대|태양광|건강|완구|문구|펫|애견|자판기|무인|스마트|온라인|뷰티|화장품|주류|와인|타워|배송|물류')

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
    out+=[('p',tidy(r['요양기관명']),number(r['좌표(Y)']),number(r['좌표(X)']),0,r['주소']) for r in table(part['약국정보서비스'])]
    return out

def buses(data):
    return [('b',tidy(r['정류장명']),number(r['위도']),number(r['경도']),0,'') for r in table(data) if tidy(r['정류장명'])]

def parks(rows):
    return [('k',tidy(r['PARK_NM']),number(r['LATITUDE']),number(r['LONGITUDE']),0,r['LNMADR'] or r['RDNMADR'])
        for r in rows if '묘지' not in r['PARK_SE'] and tidy(r['PARK_NM'])]

def clinic(name):
    """'(의)서일의료재단기장병원' -> '기장병원'"""
    n=re.sub(r'^\((?:의|재|학|사|복|주|유)[^)]*\)\s*|^(?:의료|재단|사회복지|학교)법인\s*','',name)
    return re.sub(r'^\S*?의료재단\s*(?=\S{3,})','',n).strip() or name

def shop(r):
    """A supermarket or convenience store of the shop list, or None."""
    small=r['상권업종소분류명'];name=tidy(r['상호명']);full=tidy(name+(' '+r['지점명'] if r['지점명'] and r['지점명'] not in name else ''))
    if small=='편의점':return 'c',full
    if small in ('슈퍼마켓','그 외 기타 종합 소매업') and MART.search(name) and not NOT.search(full):return 'm',full

def shops(path):
    out=[]
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            if not i.filename.lower().endswith('.csv'):continue
            with z.open(i) as f:
                for r in csv.DictReader(io.TextIOWrapper(f,'utf-8-sig')):
                    if s:=shop(r):out.append((*s,number(r['위도']),number(r['경도']),0,''))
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

def squares(items):
    """{'751_2540': {kind: [[name, north, east(, extra)], …]}}. The same name within 40 m is one place."""
    out=collections.defaultdict(lambda:collections.defaultdict(list));seen=collections.defaultdict(list);n=collections.Counter()
    for k,name,a,b,extra,_ in sorted(items,key=lambda i:(i[0],i[1],i[2],i[3])):
        if any(spots.metres(p,(a,b))<40 for p in seen[k,name]):continue
        seen[k,name].append((a,b));y,x=round(a*1e5),round(b*1e5);n[k]+=1
        out[f'{y//STEP}_{x//STEP}'][k].append([name,y%STEP,x%STEP]+([extra] if extra else []))
    return out,n

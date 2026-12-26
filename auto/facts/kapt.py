"""The weekly workbooks of the apartment management system (K-apt): what each complex is made of, and what it charges."""
import collections,http.cookiejar,json,re,statistics,time,urllib.error,urllib.parse,urllib.request
if __package__:from .build import lot,number
else:from build import lot,number

SITE='https://www.k-apt.go.kr';BOARD='/web/board/webReference/'
# The tallest homes stand 85 floors (Haeundae LCT); basements under homes stop well before 10.
TALLEST,DEEPEST=85,10
# What one home pays a month for television (Broadcasting Act decree, article 43).
LICENCE=2500
BASIC,FEES=('01','기본정보'),('03','관리비정보')

class Site:
    """The public notice board. Its files are open to anyone, but only within one visit that opened the notice first."""
    def __init__(self):
        self.open=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())).open
    def ask(self,path,data=None,**head):
        for i in range(8):
            try:
                with self.open(urllib.request.Request(SITE+path,data,{'User-Agent':'Mozilla/5.0','Accept-Language':'ko',**head}),timeout=90) as r:return r.read()
            except urllib.error.HTTPError as e:raise RuntimeError(f'k-apt HTTP {e.code}') from None
            except OSError as e:
                if i==7:raise RuntimeError(f'k-apt {type(e).__name__}') from None
                time.sleep(2+i)
    def page(self,path,form=None):return self.ask(path,form and urllib.parse.urlencode(form).encode()).decode('utf-8','replace')

def token(page):return re.search(r'name="_csrf" content="([^"]+)"',page)[1]
def fields(page):
    i=page.index('name="listForm"')
    return dict(re.findall(r'<input[^>]*name="([^"]+)"[^>]*value="([^"]*)"',page[i:i+5000]))
def newest(listing,title):
    """(notice number, '20261218') of the latest weekly notice; the older yearly ones have no day in the title."""
    found=re.findall(r'goCheck\((\d+), *0\);">\s*([^<]*?)\s*</a>',listing)
    dated=[(m[1]+m[2].zfill(2)+m[3].zfill(2),seq) for seq,t in found if title in t and (m:=re.search(r'\((\d{4})\.(\d+)\.(\d+)\.?\)',t))]
    if not dated:raise RuntimeError(f'{title} notice not found')
    day,seq=max(dated);return seq,day

def look(site,board):
    code,title=board;home=site.page(BOARD+'boardList.do')
    listing=site.page(BOARD+'boardListAjax.do',dict(scode=code,boardType='03',pageNo=1,stype='',keyword='',_csrf=token(home)))
    return newest(listing,title)+(home,)

def download(site,board,seq,home,path):
    page=site.page(BOARD+'boardView.do',dict(fields(home),seq=seq,boardSecret=0,scodeT=board[0]))
    listed=json.loads(site.ask(BOARD+'fileListData.do?seq=BOARD_FILE',json.dumps(dict(fields(page),boardPwd='')).encode(),
        **{'Content-Type':'application/json;charset=UTF-8','Accept':'application/json','X-CSRF-TOKEN':token(page)}))
    f=next(f for f in listed['data'] if board[1] in f['fileName'])
    data=site.ask('/cmm/file/BOARD/fileDownload.do?'+urllib.parse.urlencode(dict(key=f['seq'],fileName=f['fileName'])))
    if data[:2]!=b'PK':raise RuntimeError('page instead of workbook')
    with open(path,'wb') as out:out.write(data)
    return path

def rows(path,first):
    """Each row as a dict, starting below the row whose first cell is `first`."""
    import openpyxl
    book=openpyxl.load_workbook(path,read_only=True);sheet=book.worksheets[0];sheet.reset_dimensions();head=None
    for r in sheet.iter_rows(values_only=True):
        if head:yield dict(zip(head,(str(v).strip() if v is not None else '' for v in r)))
        elif r and r[0]==first:head=r
    if not head:raise ValueError('header not found')

def words(text):return [w for w in (t.strip() for t in (text or '').split(',')) if w and w!='없음']

def district(places,sido,name):
    """'용인기흥구' -> '용인시 기흥구', the way this system leaves out 시 before a ward."""
    if (sido,name) in places.names.values():return name
    return next((g for s,g in places.names.values() if s==sido and ' ' in g and g.replace('시 ','')==name),name)

def phone(text):
    """'02-555-7201' from any way of writing it. Mobile numbers belong to a person, so they are left out."""
    d=re.sub(r'\D','',(text or '').split(',')[0].split('/')[0])
    m=re.fullmatch(r'(02|0[3-6]\d|070)(\d{3,4})(\d{4})',d) or re.fullmatch(r'()(1[5-8]\d\d)(\d{4})',d)
    return '-'.join(x for x in m.groups() if x) if m and not re.fullmatch(r'(\d)\1+',m[2]+m[3]) else None

def tallest(office,register):
    """The top floor from the two columns of the list: the one the office types and the one copied from the building register.
    Both go wrong (1 for a tower, 150 for 15, 50 for 5), and they also differ by a floor or two where the complex has
    buildings of several heights. The higher one is the top unless it is the mistake."""
    a,b=(t if t and t<=TALLEST else None for t in (office,register))
    if not a or not b:return a or b
    if min(a,b)==1:return max(a,b)
    if a==b*10:return b
    return max(a,b) if max(a,b)<=min(a,b)*2 else a

def complex(r,places):
    """One complex. Blank stays blank; 0 parking spaces means not entered."""
    name=r['단지명'];town=[r['읍면'],r['동리']] if r['읍면'] else [r['동리'],'']
    address=r['법정동주소'];tail=(address[:-len(name)] if name and address.endswith(name) else address).split()
    place=lot(('산 ' if len(tail)>1 and tail[-2]=='산' else '')+tail[-1]) if tail else ''
    used=r['사용승인일'];lifts=[number(r[k]) for k in ('승강기(승객용)','승강기(승객+화물)','승강기(장애인)','승강기(비상용)')]
    plugs=[number(r[k]) for k in ('전기차 충전시설 설치대수(지상)','전기차 충전시설 설치대수(지하)')]
    text=lambda k:r[k] if r[k] not in ('','-','.','없음','기타') else None
    # Floors are typed in by hand: 200 for 20, 21 basements for 2. The height the building register states comes first,
    # and what no home in the country reaches is left out.
    top=tallest(number(r['최고층수']),number(r.get('최고층수(건축물대장상)')));low=number(r['지하층수'])
    row=dict(k=r['단지코드'],n=name,b=places.current('0'*10,r['시도'],district(places,r['시도'],r['시군구']),*town) or '',l=place,
        hh=number(r['세대수']) or None,d=number(r['동수']) or None,u=used[:6] if re.fullmatch(r'(19|20)\d{6}',used) else None,
        heat=r['난방방식'] or None,form=r.get('분양형태') or None,own=number(r.get('분양세대수')) or None,pub=number(r.get('임대세대수(공공)')) or None,pri=number(r.get('임대세대수(민간)')) or None,hall=r['복도유형'] or None,by=text('시공사'),park=number(r['총주차대수']) or None,ev=sum(x or 0 for x in plugs) or None,
        lift=sum(x or 0 for x in lifts) or None,frame=text('건물구조'),top=top,low=low if low and low<=DEEPEST else None,
        cctv=number(r['CCTV대수']) or None,run=text('관리방식'),tel=phone(r['관리사무소 연락처']),fac=words(r['부대복리시설'])+words(r['주민운동시설']) or None)
    return {k:v for k,v in row.items() if v is not None}

def money(v):
    try:return max(float(v or 0),0)
    except ValueError:return 0

def fees(table,homes,listed=None):
    """{complex: [month, shared, own use, repair reserve, [lowest, month], [highest, month], months]}: won a month for one home,
    which is what the whole complex was charged divided by its number of homes. Months without both main parts are not finished.

    The office types its number of homes by hand, and some are wrong (9 for 554, 2610 for 261). The homes that pay the
    television fee tell. `listed` gives the number of homes the register has on the office's lot, where that is the same
    building (see `same`). A count that cannot be right is replaced by the register's when the paying homes fit that one,
    and the count used is written as an eighth value. With more paying homes than counted and nothing to set it right,
    the bills may also cover shops or offices in the building: the amount stays and a ninth value 1 says so.
    A complex is written as 0, nothing divided, when its count cannot be right and no amount comes out of it: far more
    homes pay than counted and the amount is beyond what a home pays, or the register has five times the homes and
    no television fee tells."""
    got=collections.defaultdict(dict);paid=collections.defaultdict(list);listed=listed or {}
    for r in table:
        k=r['단지코드'];n=homes.get(k);parts=[money(r[x]) for x in ('공용관리비(합계)','개별사용료계','장충금 월부과액')]
        if n and parts[0]>0 and parts[1]>0:got[k][r['발생년월(YYYYMM)']]=parts
        if n and money(r.get('TV수신료'))>0:paid[k].append(money(r['TV수신료'])/LICENCE)
    out={}
    for k,months in got.items():
        n=count=homes[k];reg=listed.get(k);pay=statistics.median(paid[k]) if len(paid[k])>=3 else None;mixed=doubt=0
        fits=bool(reg) and pay is not None and reg*.5<=pay<=reg*1.05
        if pay is not None and pay>n*1.2:
            if fits:count=reg
            else:mixed=1;doubt=pay>n*1.5
        elif fits and n>=reg*5:count=reg
        elif reg and n*5<reg and pay is None:doubt=1
        each={m:[p/count for p in parts] for m,parts in months.items()}
        mid=statistics.median(sum(p) for p in each.values())
        # A slipped digit shows as a month several times the usual one.
        good={m:p for m,p in each.items() if mid/3<=sum(p)<=mid*3 and 30000<=sum(p)<=2000000}
        if not good:
            if doubt:out[k]=0
            continue
        last=max(good);total=sorted((round(sum(p),-2),m) for m,p in good.items())
        out[k]=[last,*(int(round(p,-2)) for p in good[last]),[int(total[0][0]),total[0][1]],[int(total[-1][0]),total[-1][1]],len(good)]
        if count!=n or mixed:out[k]+=[count if count!=n else 0]+[1]*mixed
    return out

def digits(text):return set(re.findall(r'\d+',str(text or '')))
def bare(text):return re.sub(r'맨션|타운|빌라|주택|\d+차?|[a-z]?동$','',re.sub(r'[\s()\[\]·,.\-]|아파트|단지','',str(text or '')).lower())
def other(a,b):
    """Whether two names point at different complexes: no number in common (금호1, 금호6), or without numbers neither name inside the other."""
    p,q=digits(a),digits(b)
    if p and q:return not p&q
    u,v=bare(a),bare(b);return not u or not v or not (u in v or v in u)

def same(r,rows):
    """The register's entry for the office's own complex among those on its lot (`rows`), or None when that cannot be told:
    one apartment entry, built in the same month."""
    flats=[x for x in rows if x[2]==1]
    return flats[0] if len(flats)==1 and flats[0][4] and r.get('u') and r['u']==flats[0][5] else None

def whole(r,rows):
    """False for an office that belongs to another complex on the lot (장미3차 where the register has 장미2차): it answers for
    under two thirds of the homes, was built in another month and carries another name. An office for one part of the
    complex (the rental buildings, the first phase) still counts: the screen shows it and says how many homes it answers for."""
    flats=[x for x in rows if x[2]==1]
    if len(flats)!=1 or not r.get('hh') or not flats[0][4]:return True
    x=flats[0]
    return not (r['hh']*1.5<x[4] and r.get('u') and x[5] and r['u']!=x[5] and other(r.get('n'),x[1]))

"""The weekly workbooks of the apartment management system (K-apt): what each complex is made of, and what it charges."""
import collections,http.cookiejar,json,re,statistics,time,urllib.error,urllib.parse,urllib.request
if __package__:from .build import lot,number
else:from build import lot,number

SITE='https://www.k-apt.go.kr';BOARD='/web/board/webReference/'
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

def complex(r,places):
    """One complex. Blank stays blank; 0 parking spaces means not entered."""
    name=r['단지명'];town=[r['읍면'],r['동리']] if r['읍면'] else [r['동리'],'']
    address=r['법정동주소'];tail=(address[:-len(name)] if name and address.endswith(name) else address).split()
    place=lot(('산 ' if len(tail)>1 and tail[-2]=='산' else '')+tail[-1]) if tail else ''
    used=r['사용승인일'];lifts=[number(r[k]) for k in ('승강기(승객용)','승강기(승객+화물)','승강기(장애인)','승강기(비상용)')]
    plugs=[number(r[k]) for k in ('전기차 충전시설 설치대수(지상)','전기차 충전시설 설치대수(지하)')]
    text=lambda k:r[k] if r[k] not in ('','-','.','없음','기타') else None
    row=dict(k=r['단지코드'],n=name,b=places.current('0'*10,r['시도'],district(places,r['시도'],r['시군구']),*town) or '',l=place,
        hh=number(r['세대수']) or None,d=number(r['동수']) or None,u=used[:6] if re.fullmatch(r'(19|20)\d{6}',used) else None,
        heat=r['난방방식'] or None,hall=r['복도유형'] or None,by=text('시공사'),park=number(r['총주차대수']) or None,ev=sum(x or 0 for x in plugs) or None,
        lift=sum(x or 0 for x in lifts) or None,frame=text('건물구조'),top=number(r['최고층수']) or None,low=number(r['지하층수']) or None,
        cctv=number(r['CCTV대수']) or None,run=text('관리방식'),tel=phone(r['관리사무소 연락처']),fac=words(r['부대복리시설'])+words(r['주민운동시설']) or None)
    return {k:v for k,v in row.items() if v is not None}

def money(v):
    try:return max(float(v or 0),0)
    except ValueError:return 0

def fees(table,homes):
    """{complex: [month, shared, own use, repair reserve, [lowest, month], [highest, month], months]}: won a month for one home,
    which is what the whole complex was charged divided by its number of homes. Months without both main parts are not finished."""
    got=collections.defaultdict(dict)
    for r in table:
        n=homes.get(r['단지코드']);parts=[money(r[k]) for k in ('공용관리비(합계)','개별사용료계','장충금 월부과액')]
        if n and parts[0]>0 and parts[1]>0:got[r['단지코드']][r['발생년월(YYYYMM)']]=[p/n for p in parts]
    out={}
    for k,months in got.items():
        mid=statistics.median(sum(p) for p in months.values())
        # A slipped digit shows as a month several times the usual one.
        good={m:p for m,p in months.items() if mid/3<=sum(p)<=mid*3 and 30000<=sum(p)<=2000000}
        if not good:continue
        last=max(good);total=sorted((round(sum(p),-2),m) for m,p in good.items())
        out[k]=[last,*(int(round(p,-2)) for p in good[last]),[int(total[0][0]),total[0][1]],[int(total[-1][0]),total[-1][1]],len(good)]
    return out

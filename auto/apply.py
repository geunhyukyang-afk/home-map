"""청약홈 분양 공고를 전국에서 받아 app/nat/apply.json에 적는다.

공공데이터포털 "한국부동산원_청약홈 분양정보 조회 서비스"(15098547)를 쓴다. 활용신청이 승인되기 전에는
아무것도 바꾸지 않고 끝난다. 하나라도 모양이 어긋나면 앞서 받은 자료를 그대로 둔다.
"""
import json,os,re,sys,urllib.error,urllib.parse,urllib.request
from datetime import datetime,timedelta,timezone
from pathlib import Path
KST=timezone(timedelta(hours=9))
BASE='https://api.odcloud.kr/api/ApplyhomeInfoDetailSvc/v1/'
OUT=Path('app/nat/apply.json')
SIDO=['서울','경기','인천','부산','대구','광주','대전','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주']
DAYS=75
class Denied(Exception):pass

def day(v):
    """2026-12-23 또는 20261223만 날짜로 읽는다."""
    m=re.fullmatch(r'(\d{4})-?(\d{2})-?(\d{2})',str(v or '').strip())
    if not m:return ''
    try:return datetime(*map(int,m.groups())).strftime('%Y-%m-%d')
    except ValueError:return ''
def span(row,*starts):
    """앞 글자가 같은 날짜 칸 가운데 가장 이른 날과 늦은 날."""
    got=sorted(d for k,v in row.items() if k.startswith(starts) and (d:=day(v)))
    return got if len(got)<2 else [got[0],got[-1]]
def event(name,days):
    if not days:return None
    return [name,days[0]] if days[0]==days[-1] else [name,days[0],days[-1]]
def address(row):
    """주소를 낱말로 나눈다. 화성특례시처럼 적은 곳은 화성시와 같은 곳이다."""
    return [re.sub('특례시$','시',w) for w in str(row.get('HSSPLY_ADRES') or '').split()]
def place(row):
    """시도와 시군구. 시도를 모르면 싣지 않는다."""
    sido=str(row.get('SUBSCRPT_AREA_CODE_NM') or '').strip()
    if sido not in SIDO:return ''
    words=address(row)
    # '검단신도시'처럼 지구 이름으로 시작하는 주소는 시군구가 아니다.
    city=words[1] if len(words)>1 and re.fullmatch(r'[가-힣]{2,}[시군구]',words[1]) and not words[1].endswith('도시') else ''
    if sido=='세종' or not city:return '경기' if sido=='경기' else sido
    return re.sub('[시군]$','',city) if sido=='경기' else sido+' '+city
PREFIX=dict(서울='11',부산='26',대구='27',인천='28',광주='12',전남='12',대전='30',울산='31',세종='36',경기='41',충북='43',충남='44',전북='52',경북='47',경남='48',제주='50',강원='51')
def code(row,codes):
    """주소에 든 시군구의 번호. 하나로 정해지지 않으면 비운다. 대출 한도가 지역마다 달라 짐작하지 않는다."""
    sido=str(row.get('SUBSCRPT_AREA_CODE_NM') or '').strip()
    words=address(row)
    if sido not in PREFIX:return ''
    here=[(c,v[1].split()) for c,v in codes.items() if c.startswith(PREFIX[sido])]
    if sido=='세종':return here[0][0] if len(here)==1 else ''
    hit=[c for c,n in here if n and words[1:1+len(n)]==n]
    if not hit:
        # 주소가 지구 이름으로 시작하면 괄호 안에 적힌 주소에서 찾는다. 여럿이 걸리면 비운다.
        flat=[w.strip('(),') for w in words]
        hit=sorted({c for c,n in here if n and any(flat[i:i+len(n)]==n for i in range(1,len(flat)))})
    return hit[0] if len(hit)==1 else ''
def area(v):
    m=re.match(r'0*(\d+)(?:\.\d+)?\s*([A-Z]?)',str(v or '').strip())
    return m and m[1]+'㎡'+(' '+m[2] if m[2] else '')
def sizes(r):
    num=lambda v:float(m[0]) if (m:=re.match(r'\d+(?:\.\d+)?',str(v or '').strip())) else 0
    own,whole=round(num(r.get('HOUSE_TY')),4),round(num(r.get('SUPLY_AR')),4)
    # 공급면적은 전용면적보다 넓다. 두 배를 넘으면 다른 값이 들어온 것으로 본다.
    n=str(r.get('SUPLY_HSHLDCO') or '').replace(',','')
    return own,whole if own<whole<own*2 else 0,int(n) if n.isdigit() else 0
def prices(rows):
    """주택형마다 가장 높은 분양가(만원). 같은 이름은 낮은 값과 높은 값을 함께 적는다.

    뒤에 [전용면적, 공급면적, 세대수]를 붙인다. 모르는 값은 0이고, 이름이 같아도 면적이 다르면 면적을 0으로 둔다."""
    got,size={},{}
    for r in rows:
        name,won=area(r.get('HOUSE_TY')),re.sub(r'[,\s]','',str(r.get('LTTOT_TOP_AMOUNT') or ''))
        if name and won.isdigit() and 1000<=int(won)<=5000000:got.setdefault(name,[]).append(int(won));size.setdefault(name,[]).append(sizes(r))
    one=lambda v:v[0] if len(set(v))==1 else 0
    more=lambda k:[one([x[0] for x in size[k]]),one([x[1] for x in size[k]]),sum(x[2] for x in size[k]) if all(x[2] for x in size[k]) else 0]
    say=lambda v:f'{v/10000:.4f}'.rstrip('0').rstrip('.')+'억'
    return [[k,say(min(v)) if min(v)==max(v) else say(min(v))+'~'+say(max(v)),more(k)] for k,v in got.items()]
def item(row,left,rows=(),codes={}):
    no,title,reg=str(row.get('HOUSE_MANAGE_NO') or ''),' '.join(str(row.get('HOUSE_NM') or '').split()),place(row)
    if not re.fullmatch(r'\d{8,12}',no) or not title or not reg:return None
    steps=[event('공고',span(row,'RCRIT_PBLANC_DE'))]
    # 계약 취소분은 특별공급만 받는 공고가 있다. 둘을 한 접수로 묶으면 누구나 넣는 것처럼 보인다.
    special=left and span(row,'SPSPLY_RCEPT_')
    if special:steps+=[event('특별공급',special),event('일반공급',span(row,'GNRL_RCEPT_'))]
    elif left:steps.append(event('접수',span(row,'SUBSCRPT_RCEPT_') or span(row,'GNRL_RCEPT_')))
    else:
        steps+=[event('특별공급',span(row,'SPSPLY_RCEPT_')),event('1순위',span(row,'GNRL_RNK1_')),event('2순위',span(row,'GNRL_RNK2_'))]
        if not any(steps[1:]):steps.append(event('접수',span(row,'RCEPT_')))
    if not any(steps[1:]):return None
    steps+=[event('당첨 발표',span(row,'PRZWNER_PRESNATN_DE')),event('계약',span(row,'CNTRCT_CNCLS_'))]
    kind=str(row.get('HOUSE_DTL_SECD_NM') or '')
    secd={'04':'무순위(사후)','06':'계약 취소분 재공급','11':'임의공급'}
    ty=secd.get(str(row.get('HOUSE_SECD') or '').zfill(2),'무순위') if left else '공공분양' if '국민' in kind else '민영 분양'
    note=[]
    n=str(row.get('TOT_SUPLY_HSHLDCO') or '').replace(',','')
    if n.isdigit() and int(n):note.append(f'{int(n):,}세대')
    if row.get('HSSPLY_ADRES'):note.append(' '.join(str(row['HSSPLY_ADRES']).split()))
    m=re.fullmatch(r'(\d{4})(\d{2})',str(row.get('MVN_PREARNGE_YM') or ''))
    if m:note.append(f'입주 예정 {m[1]}.{m[2]}')
    if row.get('MDHS_TELNO'):note.append('문의 '+str(row['MDHS_TELNO']).strip())
    notice=str(row.get('PBLANC_NO') or '')
    out=dict(id='hm-'+no,no=no,cat='무순위' if left else '분양',ty=ty,reg=reg,t=title,s=[x for x in steps if x],n='. '.join(note))
    # 경쟁률 자료(cmpet.py)를 찾는 공고번호. 지금까지는 주택관리번호와 늘 같았다.
    if re.fullmatch(r'\d{8,12}',notice):out['pn']=notice
    sg=code(row,codes)
    if sg:
        out['sg']=sg
        # 시도만 적힌 곳은 찾은 시군구 이름을 붙인다(경기는 시 이름만). 세종은 시군구 이름이 비어 있다.
        town=codes[sg][1].split()[:1];sido=str(row.get('SUBSCRPT_AREA_CODE_NM') or '').strip()
        if town and reg==sido and sido!='세종':out['reg']=re.sub('[시군]$','',town[0]) if sido=='경기' else sido+' '+town[0]
    # 팔기와 살기, 대출에 제한이 걸리는 표시. 공고에 Y라고 적힌 것만 싣는다.
    rule=[k for f,k in (('SPECLT_RDN_EARTH_AT','투기과열지구'),('MDAT_TRGET_AREA_SECD','청약과열지역'),('PARCPRC_ULS_AT','분양가상한제')) if str(row.get(f) or '').strip().upper()=='Y']
    if rule:out['rule']=rule
    price=prices(rows)
    if price:out['price']=price
    return out
def pages(call,name,**cond):
    rows,page=[],1
    while True:
        doc=call(name,page,cond)
        data,total=doc['data'],int(doc['matchCount'] if doc.get('matchCount') is not None else doc['totalCount'])
        if not isinstance(data,list):raise ValueError(name)
        rows+=data
        if len(rows)>=total or not data:break
        page+=1
        if page>30:raise ValueError('쪽 수')
    if len(rows)!=total:raise ValueError('건수')
    return rows
def gather(call,today,codes={}):
    since=(today-timedelta(days=DAYS)).isoformat()
    out,seen=[],0
    for left,name in ((False,'APTLttotPblanc'),(True,'RemndrLttotPblanc')):
        rows=pages(call,f'get{name}Detail',**{'cond[RCRIT_PBLANC_DE::GTE]':since})
        for row in rows:
            seen+=1
            it=item(row,left)
            if not it:continue
            last=max(x[-1] for x in it['s'][1:])
            if it['s'][0][1]<since or last<(today-timedelta(days=30)).isoformat():continue
            kinds=pages(call,f'get{name}Mdl',**{'cond[HOUSE_MANAGE_NO::EQ]':it['no']})
            if any(str(k.get('HOUSE_MANAGE_NO'))!=it['no'] for k in kinds):raise ValueError('주택형')
            out.append(item(row,left,kinds,codes))
    # 한쪽이 통째로 비어 오면 받는 데 실패한 것이다. 2026-12-27 00:52에 무순위 45건이 이렇게 사라졌다.
    if {x['cat'] for x in out}!={'분양','무순위'}:raise ValueError('한쪽 공고가 비어 있음')
    # 자료 모양이 바뀌어 대부분 못 읽으면 싣지 않는다.
    if not seen or len({x['no'] for x in out})!=len(out) or not out:raise ValueError('공고')
    return sorted(out,key=lambda x:(x['s'][0][1],x['no']),reverse=True)
def caller(key,base=BASE):
    def call(name,page,cond):
        q=urllib.parse.urlencode(dict(page=page,perPage=100,serviceKey=urllib.parse.unquote(key),**cond))
        for turn in range(3):
            try:
                with urllib.request.urlopen(base+name+'?'+q,timeout=20) as res:return json.loads(res.read(8000000))
            except urllib.error.HTTPError as e:
                if e.code in (401,403):raise Denied(str(e.code)) from None
                if turn==2:raise
            except (OSError,TimeoutError):
                if turn==2:raise
    return call
def main():
    key=os.getenv('APPLY_KEY','').strip() or os.getenv('DATA_GO_KR_KEY','').strip()
    now=datetime.now(KST)
    if not key:return print('청약 공고: 열쇠 없음')
    try:items=gather(caller(key),now.date(),json.loads(Path('auto/codes.json').read_text()))
    except Denied as e:return print('청약 공고: 접근 거부',e,'· 앞 자료 유지')
    except Exception as e:return print('::warning::청약 공고를 받지 못해 앞 자료를 둠 '+type(e).__name__)
    OUT.write_text(json.dumps(dict(at=now.strftime('%Y-%m-%d %H:%M'),items=items),ensure_ascii=False,separators=(',',':')))
    print('청약 공고',len(items),'건')
if __name__=='__main__':main()

"""금리와 대출 상품을 공식 출처에서 하루 한 번 받아 app/rates.json에 적는다.

app/facts/rates.json (앱 스레드와 맞춘 모양. 앱은 값이 없거나 숫자가 아니면 app/rules.js의 값을 쓴다)
  upd     이번에 돌린 시각 ('2026-12-25T07:17+09:00')
  items
    base    한국은행 기준금리      {v, asof(바뀐 날), prev(바로 앞 금리)}
    bogeum  보금자리론 금리        {rows:[[만기 년, 금리], …], asof(적용일)}
    didim   디딤돌 대출 금리        {rows:[[연소득 만원, [10년, 15년, 20년, 30년]], …], asof(적용일)}
    banks   은행 주택담보대출 상품  {rows:[{bank, name, type(변동|고정|그 밖의 말 그대로), min, max, avg(전달 평균, 없으면 null), pay(상환), loan(담보)}], asof(공시 달 'YYYY-MM')}
  항목마다 src(출처 이름), url(출처 주소), ok(마지막으로 제대로 받은 시각)가 붙는다.

지키는 것
- 항목마다 따로 받는다. 못 받은 항목은 앞의 값을 그대로 두고 fail(시도한 시각)과 why(까닭)만 적는다.
  ok는 마지막으로 제대로 받은 시각이라 실패해도 바뀌지 않는다. 한 번도 못 받은 항목은 값도 ok도 없다.
- 받은 값이 이상하면(범위 밖, 줄 수 부족) 받지 못한 것으로 본다.
- 열쇠와 열쇠가 든 주소는 어디에도 찍지 않는다.
- 은행연합회(코픽스)는 누리집이 자동 수집을 막아 두어(robots.txt 전체 금지) 받지 않는다.
"""
import json,os,re,sys,time,urllib.error,urllib.parse,urllib.request

OUT='app/facts/rates.json'
BOK='https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643'
HF='https://apis.data.go.kr/B551408/'
FIN='https://finlife.fss.or.kr/finlifeapi/mortgageLoanProductsSearch.json'
SRC=dict(base=('한국은행',BOK),
         bogeum=('한국주택금융공사 (공공데이터포털 15082039)','https://www.data.go.kr/data/15082039/openapi.do'),
         didim=('한국주택금융공사 (공공데이터포털 15082028)','https://www.data.go.kr/data/15082028/openapi.do'),
         banks=('금융감독원 금융상품한눈에','https://finlife.fss.or.kr'))

class Skip(Exception):
    """받지 못한 까닭을 화면에 적을 말로 알린다."""

def now():return time.strftime('%Y-%m-%dT%H:%M+09:00',time.gmtime(time.time()+32400))

def fetch(url,seconds=25):
    """열쇠가 주소에 들어 있을 수 있어 실패해도 주소를 알리지 않는다."""
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'home-map rates (github actions)','Accept':'*/*'}),timeout=seconds) as r:return r.read()
    except urllib.error.HTTPError as e:
        body=e.read(600).decode('utf-8','replace')
        if e.code in(401,403) or 'SERVICE_KEY_IS_NOT_REGISTERED' in body or 'SERVICE_ACCESS_DENIED' in body:raise Skip('활용신청 전이거나 승인이 아직 반영되지 않음') from None
        if e.code==429:raise Skip('하루 호출 한도') from None
        raise Skip(f'응답 {e.code}') from None
    except Exception as e:
        raise Skip('연결 안 됨 ('+type(e).__name__+')') from None

def rate(v,low=0,high=15):
    try:n=float(v)
    except (TypeError,ValueError):raise Skip('금리 값이 숫자가 아님') from None
    if not low<n<high:raise Skip('금리 값이 범위 밖')
    return round(n,3)

def day(text):
    d=re.sub(r'\D','',str(text))
    if len(d)!=8 or not('20000101'<=d<='20991231'):raise Skip('날짜를 읽지 못함')
    return f'{d[:4]}-{d[4:6]}-{d[6:]}'

def base_of(html,today):
    """한국은행 기준금리 추이 표. 맨 위 줄이 지금 금리다."""
    text=' '.join(re.sub(r'<[^>]+>',' ',html).split())
    rows=[(f'{y}-{m}-{d}',rate(v,0,10)) for y,m,d,v in re.findall(r'(\d{4})\s+(\d{2})월\s+(\d{2})일\s+(\d{1,2}\.\d{1,2})(?!\d)',text)]
    if len(rows)<10:raise Skip('기준금리 표를 읽지 못함')
    if any(a[0]<=b[0] for a,b in zip(rows,rows[1:])) or rows[0][0]>today:raise Skip('기준금리 표의 날짜 차례가 이상함')
    if any(abs(a[1]-b[1])>1.5 for a,b in zip(rows,rows[1:6])):raise Skip('기준금리가 한 번에 너무 크게 바뀜')
    return dict(v=rows[0][1],asof=rows[0][0],prev=rows[1][1])

def rows_of(data):
    """공공데이터포털 응답에서 금리 적용일이 있는 줄만 찾는다(감싼 모양이 달라도 읽는다)."""
    out=[]
    def walk(x):
        if isinstance(x,dict):
            if 'applyDy' in x:out.append(x)
            for v in x.values():walk(v)
        elif isinstance(x,list):
            for v in x:walk(v)
    walk(data);return out

def latest(rows,today):
    rows=[(day(r['applyDy']),r) for r in rows]
    rows=[x for x in rows if x[0]<=today]
    if not rows:raise Skip('적용 중인 금리 줄이 없음')
    return max(rows,key=lambda x:x[0])

def bogeum_of(rows,today):
    since,r=latest(rows,today)
    return dict(rows=[[y,rate(r.get(f'interest_{y}y'))] for y in(10,15,20,30)],asof=since)

def didim_of(rows,today):
    since,r=latest(rows,today)
    return dict(rows=[[inc,[rate(r.get(f'interest_{y}y_{inc}')) for y in(10,15,20,30)]] for inc in(2000,4000,6000)],asof=since)

def bank_of(pages):
    """금융상품한눈에 주택담보대출. 상품과 금리 줄을 이어 한 줄씩 만든다."""
    names={};out=[];month=''
    for p in pages:
        r=p.get('result') or {}
        if str(r.get('err_cd'))!='000':raise Skip('금융감독원 응답 오류 '+str(r.get('err_cd'))[:6])
        for b in r.get('baseList') or []:
            names[b.get('fin_co_no'),b.get('fin_prdt_cd')]=(str(b.get('kor_co_nm','')).strip(),str(b.get('fin_prdt_nm','')).strip());month=max(month,str(b.get('dcls_month','')))
        for o in r.get('optionList') or []:
            who=names.get((o.get('fin_co_no'),o.get('fin_prdt_cd')))
            if not who or o.get('lend_rate_min') is None or o.get('lend_rate_max') is None:continue
            low,high=rate(o['lend_rate_min'],0,25),rate(o['lend_rate_max'],0,25)
            if low>high:raise Skip('최저 금리가 최고 금리보다 큼')
            avg=o.get('lend_rate_avg')
            kind=str(o.get('lend_rate_type_nm','')).strip()
            out.append(dict(bank=who[0],name=who[1],type='변동' if '변동' in kind else '고정' if '고정' in kind else kind,min=low,max=high,avg=rate(avg,0,25) if avg not in(None,'') else None,pay=str(o.get('rpay_type_nm','')).strip(),loan=str(o.get('mrtg_type_nm','')).strip()))
    if len(out)<10 or not re.fullmatch(r'20\d{4}',month):raise Skip('상품 줄이 너무 적음')
    return dict(rows=sorted(out,key=lambda x:(x['min'],x['bank'],x['name'])),asof=f'{month[:4]}-{month[4:]}')

def hf(path,key):
    if not key:raise Skip('열쇠 없음 (DATA_GO_KR_KEY)')
    def page(n):
        try:return json.loads(fetch(HF+path+'?'+urllib.parse.urlencode(dict(serviceKey=key,pageNo=n,numOfRows=100,dataType='JSON'))))
        except ValueError:raise Skip('응답을 읽지 못함') from None
    first=page(1);rows=rows_of(first);total=0
    def count(x):
        nonlocal total
        if isinstance(x,dict):
            if str(x.get('totalCount','')).isdigit():total=max(total,int(x['totalCount']))
            for v in x.values():count(v)
    count(first)
    if total>100:rows+=rows_of(page((total+99)//100))
    if not rows:raise Skip('활용신청 전이거나 금리 줄이 없음')
    return rows

def bank(key):
    if not key:raise Skip('열쇠 없음 (FINLIFE_KEY)')
    pages=[];n=1
    while n<=20:
        try:p=json.loads(fetch(FIN+'?'+urllib.parse.urlencode(dict(auth=key,topFinGrpNo='020000',pageNo=n))))
        except ValueError:raise Skip('응답을 읽지 못함') from None
        pages.append(p)
        try:last=int((p.get('result') or {}).get('max_page_no') or 1)
        except ValueError:last=1
        if n>=last:break
        n+=1
    return bank_of(pages)

def merge(old,name,get,at):
    """받으면 새 값과 ok, 못 받으면 앞의 값에 fail과 why만."""
    src,url=SRC[name]
    try:
        return dict(get(),ok=at,src=src,url=url),None
    except Skip as e:
        keep={k:v for k,v in (old or {}).items() if k not in('fail','why')}
        return dict(keep,fail=at,why=str(e),src=src,url=url),str(e)

def main():
    at=now();today=at[:10]
    try:old=json.load(open(OUT)).get('items') or {}
    except (OSError,ValueError,AttributeError):old={}
    key=os.environ.get('DATA_GO_KR_KEY','');fin=os.environ.get('FINLIFE_KEY','')
    jobs=dict(base=lambda:base_of(fetch(BOK).decode('utf-8','replace'),today),
              bogeum=lambda:bogeum_of(hf('u-loan-rate/uloan-info',key),today),
              didim=lambda:didim_of(hf('didimdol-loan-rate/didimdol-info',key),today),
              banks=lambda:bank(fin))
    items={};bad=0
    for name,get in jobs.items():
        items[name],why=merge(old.get(name),name,get,at)
        print(name,'받음' if not why else '못 받음: '+why,flush=True);bad+=bool(why)
    json.dump({'upd':at,'items':items},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
    return bad

if __name__=='__main__':
    main()

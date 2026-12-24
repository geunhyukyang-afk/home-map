import os,re,urllib.request,urllib.parse
UA={'User-Agent':'Mozilla/5.0 (compatible; data-check)','Accept':'text/html,application/json,*/*','Accept-Language':'ko'}
def get(u,data=None):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA,data=data),timeout=25);b=r.read()
        return r.status,b,r.headers.get('Content-Type','')
    except Exception as e:
        return getattr(e,'code',0),(e.read() if hasattr(e,'read') else str(e).encode()),''
def text(b):
    for c in ('utf-8','euc-kr','cp949'):
        try:t=b.decode(c);break
        except Exception:t=None
    t=t or b.decode('utf-8','replace')
    t=re.sub(r'(?is)<(script|style)[^>]*>.*?</\1>',' ',t)
    return ' '.join(re.sub(r'<[^>]+>',' ',t).split())
def show(name,u,keys=(),data=None,n=600):
    s,b,ct=get(u,data);t=text(b);print('==',name,s,len(b),ct,flush=True)
    hit=False
    for k in keys:
        for m in list(re.finditer(k,t))[:2]:
            hit=True;print('  [',k,']',t[max(0,m.start()-150):m.start()+n])
    if not hit:print('  ',t[:n])
for h in ('www.hf.go.kr','nhuf.molit.go.kr','portal.kfb.or.kr','finlife.fss.or.kr','www.bok.or.kr','ecos.bok.or.kr','www.kfb.or.kr','www.myhome.go.kr','www.onbid.co.kr','apply.lh.or.kr'):
    s,b,_=get(f'https://{h}/robots.txt');print('robots',h,s,repr(b[:300].decode('utf-8','replace')),flush=True)
show('hf rate','https://www.hf.go.kr/ko/interest-rate-guidance.do',('보금자리론','기준일','적용'),n=900)
show('nhuf didim','https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030101.jsp',('대출금리','연 '),n=900)
show('nhuf baby','https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030601.jsp',('대출금리',),n=900)
show('kfb cofix','https://portal.kfb.or.kr/fingoods/cofix.php',('신규취급액','잔액'),n=700)
show('kfb cofix2','https://www.kfb.or.kr/',('COFIX','코픽스'),n=400)
show('finlife','https://finlife.fss.or.kr/finlifeapi/mortgageLoanProductsSearch.json?auth=&topFinGrpNo=020000&pageNo=1')
show('finlife page','https://finlife.fss.or.kr/finlife/api/fncCoApi/list.do?menuNo=700051',('인증키','신청'),n=500)
show('bok','https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643',('2026',),n=200)
k=os.environ.get('DATA_GO_KR_KEY','')
q=urllib.parse.urlencode({'serviceKey':k,'pageNo':1,'numOfRows':5,'resultType':'json'})
s,b,ct=get('https://apis.data.go.kr/1160100/GetHousFinGdsInfoService/getHousFinGdsInfo?'+q);print('== 15178802',s,text(b).replace(k,'***')[:700])

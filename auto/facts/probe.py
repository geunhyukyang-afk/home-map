import os,re,urllib.request,urllib.parse
UA={'User-Agent':'Mozilla/5.0 (compatible; data-check)','Accept':'*/*','Accept-Language':'ko'}
def get(u,data=None,h={}):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={**UA,**h},data=data),timeout=25);b=r.read()
        return r.status,b
    except Exception as e:
        return getattr(e,'code',0),(e.read() if hasattr(e,'read') else str(e).encode())
k=os.environ.get('DATA_GO_KR_KEY','')
for path in ('didimdol-loan-rate/didimdol-info','bogeumjari-loan-rate/bogeumjari-info','bogeum-loan-rate/bogeum-info'):
    q=urllib.parse.urlencode({'serviceKey':k,'pageNo':1,'numOfRows':5,'dataType':'JSON'})
    s,b=get('https://apis.data.go.kr/B551408/'+path+'?'+q);print('==',path,s,b.decode('utf-8','replace').replace(k,'***')[:900],flush=True)
s,b=get('https://www.hf.go.kr/ko/interest-rate-guidance.do');t=b.decode('utf-8','replace');print('hf',s,len(t))
for m in list(re.finditer(r'listBgmlBasisRatSvo|BasisRat',t))[:6]:print('  ..',' '.join(t[max(0,m.start()-200):m.start()+250].split()))
for m in sorted(set(re.findall(r'''["'](/[A-Za-z0-9_/.-]+\.(?:do|json|ajax))["']''',t)))[:80]:print('  url',m)
for m in sorted(set(re.findall(r'''src=["']([^"']+\.js[^"']*)["']''',t)))[:40]:print('  js',m)
for u in ('https://www.hf.go.kr/robots.txt','https://bank.hf.go.kr/robots.txt'):
    s,b=get(u);print('robots',u,s,repr(b[:200].decode('utf-8','replace')))

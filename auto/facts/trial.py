import sys,json,re,os,urllib.parse,urllib.request,urllib.error,collections
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(*t):print('@@',*t,flush=True)
def api(url,**q):
    q=urllib.parse.urlencode(q|dict(serviceKey=urllib.parse.unquote(os.environ['DATA_GO_KR_KEY'].strip())))
    for turn in range(3):
        try:
            with urllib.request.urlopen(url+'?'+q,timeout=30) as r:return r.status,r.read().decode('utf-8','replace')
        except urllib.error.HTTPError as e:return e.code,e.read(400).decode('utf-8','replace')
        except Exception as e:
            if turn==2:return 0,type(e).__name__
A=json.loads(Path('app/nat/apply.json').read_text())['items'];B='https://api.odcloud.kr/api/ApplyhomeInfoCmpetRtSvc/v1/';out={}
OPS=('getAPTLttotPblancCmpet','getAptLttotPblancScore','getAPTSpsplyReqstStus','getRemndrLttotPblancCmpet','getUrbtyOfctlLttotPblancCmpet','getPblPvtRentLttotPblancCmpet','getCancResplLttotPblancCmpet','getOPTLttotPblancCmpet')
ok=0
for n in OPS:
    s,t=api(B+n,page=1,perPage=3);show('##',n,s,t[:1800]);out[n]=t;ok+=s==200
if ok:
    seen=collections.Counter()
    for x in A:
        k=x['ty'];seen[k]+=1
        ops=OPS if seen[k]<=6 else OPS[:3] if x['cat']=='분양' else ()
        for n in ops:
            s,t=api(B+n,page=1,perPage=200,**{'cond[HOUSE_MANAGE_NO::EQ]':x['no']})
            try:d=json.loads(t);size=d.get('matchCount',d.get('totalCount'));rows=d.get('data')
            except ValueError:size=None;rows=t[:200]
            out[x['no']+'/'+n]=rows
            if seen[k]<=6:show(k,x['t'][:18],x['s'][-2][-1],n[3:],s,size)
(O/'compet.json').write_text(json.dumps(out,ensure_ascii=False))

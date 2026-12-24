import sys,json,re,os,urllib.parse,urllib.request,zipfile,io
sys.path.insert(0,'auto/facts')
import collect as c
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(*t):print(*t,flush=True)
def api(url,**q):
    q=urllib.parse.urlencode(q|dict(serviceKey=urllib.parse.unquote(os.environ['DATA_GO_KR_KEY'].strip())))
    try:
        with urllib.request.urlopen(url+'?'+q,timeout=30) as r:return r.status,r.read().decode('utf-8','replace')
    except urllib.error.HTTPError as e:return e.code,e.read(400).decode('utf-8','replace')
    except Exception as e:return 0,type(e).__name__
if sys.argv[1]=='k':
    A=json.loads(Path('app/nat/apply.json').read_text())['items'];B='https://api.odcloud.kr/api/ApplyhomeInfoCmpetRtSvc/v1/';out={}
    for n in ('getAPTLttotPblancCmpet','getAptLttotPblancScore','getAPTSpsplyReqstStus','getRemndrLttotPblancCmpet','getUrbtyOfctlLttotPblancCmpet','getPblPvtRentLttotPblancCmpet','getCancResplLttotPblancCmpet'):
        s,t=api(B+n,page=1,perPage=5);show('##',n,s,t[:1500]);out[n]=t
    for f in ('oas/docs?namespace=ApplyhomeInfoCmpetRtSvc/v1',):
        try:t=c.get('https://infuser.odcloud.kr/'+f).decode();(O/'oas.json').write_text(t);show(len(t),re.findall(r'"/[A-Za-z]+"',t))
        except Exception as e:show(e)
    done=[x for x in A if x['cat']=='분양' and x['s'][-1][-1]<'2026-12-24'][:4]
    for x in done:
        for n in ('getAPTLttotPblancCmpet','getAptLttotPblancScore','getAPTSpsplyReqstStus'):
            s,t=api(B+n,page=1,perPage=100,**{'cond[HOUSE_MANAGE_NO::EQ]':x['no']});show(x['t'],n,s,t[:300]);out[x['no']+n]=t
    s,t=api('https://api.odcloud.kr/api/ApplyhomeInfoDetailSvc/v1/getAPTLttotPblancDetail',page=1,perPage=2);show(s,t[:1500])
    (O/'compet.json').write_text(json.dumps(out,ensure_ascii=False))
    for u,q in (('https://api.data.go.kr/openapi/tn_pubr_public_rdvlp_rcnstct_imprv_bsns_api',dict(pageNo=1,numOfRows=3,type='json')),):show(u,*[str(z)[:500] for z in api(u,**q)])
else:
    c.get(c.PORTAL+'/data/15096279/standard.do',1)
    for pk in ('15096279','15155703'):
        try:
            p=c.get(f'{c.PORTAL}/data/{pk}/standard.do').decode('utf-8','replace');(O/f'{pk}.html').write_text(p);show(pk,re.search(r'<title>(.*?)</title>',p,re.S)[1].strip(),'free',c.FREE in p,re.findall(r'openapi/\w+',p)[:3],re.findall(r'kogl[^"\']*',p)[:3])
            r=c.standard(pk);show(pk,len(r),json.dumps(r[:2],ensure_ascii=False));(O/f'{pk}.json').write_text(json.dumps(r,ensure_ascii=False))
        except Exception as e:show(pk,repr(e))
    for pk in ('15160169','15057004','3065251','15098905','15013108'):
        for kind in ('fileData','openapi'):
            try:
                p=c.get(f'{c.PORTAL}/data/{pk}/{kind}.do',2).decode('utf-8','replace');(O/f'{pk}_{kind}.html').write_text(p)
                x=re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',p));i=x.find('이용허락범위');show(pk,kind,re.search(r'<title>(.*?)</title>',p,re.S)[1].strip(),'free',c.FREE in p,x[i:i+90],re.findall(r'uddi:[0-9a-f-]+',p)[:1],set(re.findall(r'https?://[\w./-]*(?:gg|childcare|openapi)[\w./?=&-]*',p)))
            except Exception as e:show(pk,kind,repr(e)[:80])
    try:
        b=c.download('15160169',re.search(r'uddi:[^\'"]+',(O/'15160169_fileData.html').read_text())[0]);(O/'15160169.bin').write_bytes(b);show(len(b),b[:300])
    except Exception as e:show('dl',repr(e))

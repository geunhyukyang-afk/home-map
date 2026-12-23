import sys,io,csv,json,re,zipfile,collections,urllib.parse,urllib.request,os,time
sys.path.insert(0,'auto/facts')
import collect as c
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(t):print(t,flush=True)
c.get(c.PORTAL+'/data/15067528/fileData.do',1)
part=sys.argv[1]
def meta(pk,kind='fileData'):
    try:p=c.get(f'{c.PORTAL}/data/{pk}/{kind}.do').decode('utf-8','replace')
    except Exception as e:return show(f'{pk} {e}')
    t=re.search(r'<title>(.*?)</title>',p,re.S);txt=re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',p))
    i=txt.find('이용허락범위');show(f'## {pk} {t and t[1].strip()} | free={c.FREE in p} | {txt[i:i+120]} | uddi={re.findall(r"uddi:[0-9a-f-]+",p)[:1]}')




if part=='a':
    u='https://file.localdata.go.kr/file/large_scale_retail_stores/info'
    h={'Referer':u,'Accept':'text/html,*/*'}
    c.opener.open(urllib.request.Request(u,headers=h),timeout=20).read()
    r=c.opener.open(urllib.request.Request(u.replace('/file/large','/file/download/large'),headers=h),timeout=60);b=r.read();show(f'{len(b)} {r.headers.items()} {b[:200]}');(O/'mart.bin').write_bytes(b)
if part=='l':
    import ledger
    key=urllib.parse.unquote(os.environ['DATA_GO_KR_KEY'].strip());n=[0]
    def call(town,page,**lot):
        q=urllib.parse.urlencode(dict(lot,sigunguCd=town[:5],bjdongCd=town[5:],numOfRows=100,pageNo=page,serviceKey=key,_type='json'))
        for i in range(8):
            n[0]+=1
            try:
                with urllib.request.urlopen('https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo?'+q,timeout=15) as r:b=json.loads(r.read())['response']['body']
                it=(b.get('items') or {}).get('item') if isinstance(b.get('items'),dict) else []
                return int(b['totalCount']),it if isinstance(it,list) else [it]
            except urllib.error.HTTPError as e:show(f'HTTP {e.code} {e.read()[:200]}')
            except Exception as e:pass
            time.sleep(.5+i)
        raise RuntimeError('no answer')
    out={}
    for town,lots in json.load(open('auto/facts/trial.json')).items():
        t=time.time();n[0]=0
        try:g=ledger.gather(town,lots,call)
        except Exception as e:show(f'{town} {e}');continue
        out[town]={k:[v,ledger.summary(v)] for k,v in g.items()}
        show(f'{town} lots {len(lots)} found {sum(bool(v) for v in g.values())} usable {sum(v[1] is not None for v in out[town].values())} calls {n[0]} {time.time()-t:.0f}s')
        json.dump(out,open(O/'ledger.json','w'),ensure_ascii=False)

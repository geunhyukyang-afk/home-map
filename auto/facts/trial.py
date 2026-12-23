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
    for u in ('https://file.localdata.go.kr/','https://file.localdata.go.kr/file/large_scale_retail_stores/info','https://file.localdata.go.kr/file/download/large_scale_retail_stores/info?orgCode=ALL'):
        for h in ({},{'Referer':'https://file.localdata.go.kr/file/large_scale_retail_stores/info','Accept':'text/html,*/*'}):
            try:
                r=c.opener.open(urllib.request.Request(u,headers=h),timeout=20);b=r.read();show(f'{u} {r.status} {r.url} {len(b)} {r.headers.get("Content-Type")} {b[:100]}');(O/('m%d'%len(b))).write_bytes(b)
            except urllib.error.HTTPError as e:show(f'{u} {e.code} {e.read()[:300]}')
            except Exception as e:show(f'{u} {e}')

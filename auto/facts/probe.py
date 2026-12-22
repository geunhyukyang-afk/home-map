"""Keep raw copies of the keyless public files so their layout can be read once."""
import re,json,urllib.request,urllib.parse,urllib.error,http.cookiejar
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
D=Path('probe_out');D.mkdir(exist_ok=True)
def session():
    o=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    o.addheaders=[('User-Agent','Mozilla/5.0'),('Accept-Language','ko')];return o
def get(o,url,data=None):
    try:
        with o.open(url,data=data,timeout=40) as r:return r.status,dict(r.headers),r.read()
    except urllib.error.HTTPError as e:return e.code,{},e.read(3000)
    except Exception as e:print(url[:60],type(e).__name__,str(getattr(e,'reason',''))[:80],flush=True);return type(e).__name__,{},b''
def portal(pk):
    o=session();s,h,b=get(o,f'https://www.data.go.kr/data/{pk}/fileData.do');t=b.decode('utf-8','replace')
    m=re.search(r"fn_fileDataDown\('\d+', '(uddi:[^']+)'",t)
    if not m:return print(pk,s,'no link')
    s,h,b=get(o,'https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?'+urllib.parse.urlencode(dict(publicDataPk=pk,publicDataDetailPk=m[1])))
    (D/f'{pk}.meta.json').write_bytes(b);d=json.loads(b);i=d.get('fileDataRegistVO') or {}
    fid=d.get('atchFileId') or i.get('atchFileId');sn=d.get('fileDetailSn') or i.get('fileDetailSn') or 1
    s,h,b=get(o,f'https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId={fid}&fileDetailSn={sn}')
    (D/f'{pk}.bin').write_bytes(b);print(pk,s,fid,sn,len(b),h.get('Content-Disposition'),flush=True)
def std(_):
    o=session();s,h,b=get(o,'https://www.data.go.kr/data/15021148/standard.do');(D/'std.html').write_bytes(b)
    for src in sorted(set(re.findall(r'src="([^"]+\.js[^"]*)"',b.decode('utf-8','replace')))):
        if 'std' in src.lower() or 'standard' in src.lower() or 'down' in src.lower():
            _,_,j=get(o,urllib.parse.urljoin('https://www.data.go.kr/',src));(D/('std_'+re.sub(r'\W','_',src)[-60:]+'.js')).write_bytes(j)
def molit(_):
    o=session();s,h,b=get(o,'https://stat.molit.go.kr/portal/cate/statView.do?hRsId=32&hFormId=2082');(D/'molit.html').write_bytes(b)
    s,h,b=get(o,'https://stat.molit.go.kr/portal/info/terms.do');(D/'molit_terms.html').write_bytes(b)
with ThreadPoolExecutor(2) as p:
    list(p.map(lambda f:f[0](f[1]),[(portal,'15106861'),(portal,'15111714'),(portal,'15099158'),(portal,'15073269'),(std,0),(molit,0)]))

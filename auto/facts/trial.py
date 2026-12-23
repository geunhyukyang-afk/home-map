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
    for u in ('https://file.localdata.go.kr/file/large_scale_retail_stores/info','https://file.localdata.go.kr/file/download/large_scale_retail_stores/info'):
        try:b=c.get(u,1);show(f'{u} {len(b)} {b[:200]}');(O/('mart'+str(len(b)))).write_bytes(b)
        except Exception as e:show(f'{u} {e}')
if part=='c':
    p=c.get(c.PORTAL+'/data/15013108/standard.do').decode('utf-8','replace');show(re.findall('이용허락범위.{0,300}',re.sub(r'\s+',' ',p))[:2])
    r=c.standard('15013108');json.dump(r,open(O/'care.json','w'),ensure_ascii=False);show(f'{len(r)} {r[0]}')
if part=='b':
    B='https://www.k-apt.go.kr';u=B+'/web/board/webReference/boardView.do?seq=21&boardSecret=0&boardType=03&pageNo=1&keyword=&board_pwd=&scodeT=03&reb=eU1hjW8QKC5j4V3KMvyFEw%3D%3D'
    h=c.get(u).decode('utf-8','replace');(O/'kapt.html').write_text(h)
    for m in set(re.findall(r'src="([^"]+\.js[^"]*)"',h)):
        if re.search('dext|file|upload|kapt',m,re.I):
            try:b=c.get(m if m.startswith('http') else B+m,1);(O/re.sub(r'\W','_',m)).write_bytes(b);show(f'{m} {len(b)}')
            except Exception as e:show(f'{m} {e}')
    i=h.find('name="listForm"');show(re.sub(r'\s+',' ',h[i-200:i+2500]))
    t=re.search(r'name="_csrf" content="([^"]+)"',h)[1]
    f=dict(re.findall(r'<input[^>]*name="([^"]+)"[^>]*value="([^"]*)"',h[i:i+6000]));show(f)
    for body in (urllib.parse.urlencode(dict(f,_csrf=t,seq=21,boardType='03')),):
        q=urllib.request.Request(B+'/web/board/webReference/fileListData.do',body.encode(),{'X-CSRF-TOKEN':t,'X-Requested-With':'XMLHttpRequest','Referer':u})
        try:show(c.opener.open(q,timeout=30).read()[:3000].decode('utf-8','replace'))
        except Exception as e:show(f'{e} '+(e.read()[:500].decode('utf-8','replace') if hasattr(e,'read') else ''))

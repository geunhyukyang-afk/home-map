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
    for pk in ('15045013',):
        p=c.download(pk,c.newest(pk),O/f'{pk}.bin');show(f'{pk} {os.path.getsize(p)}')
    show(re.findall('이용허락범위.{0,200}',c.get(c.PORTAL+'/data/15013108/standard.do').decode('utf-8','replace'),re.S)[:2])
    show('parks free '+str(c.FREE in c.get(c.PORTAL+'/data/15012890/standard.do').decode('utf-8','replace')))
    show('15051059 free '+str(c.FREE in c.get(c.PORTAL+'/data/15051059/fileData.do').decode('utf-8','replace')))
    r=c.standard('15013108');json.dump(r,open(O/'care.json','w'),ensure_ascii=False);show(f'{len(r)} {r[0]}')
if part=='b':
    u='https://www.k-apt.go.kr/web/board/webReference/boardView.do?seq=21&boardSecret=0&boardType=03&pageNo=1&keyword=&board_pwd=&scodeT=03&reb=eU1hjW8QKC5j4V3KMvyFEw%3D%3D'
    h=c.get(u).decode('utf-8','replace');(O/'kapt.html').write_text(h);show(len(h))
    for m in sorted(set(re.findall(r'[^"\'\s]*(?:own|file|File)[^"\'\s]*\([^)]*\)',h)))[:40]:show(m)

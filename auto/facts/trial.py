import sys,json,re,os,subprocess,shutil,urllib.parse,urllib.request,urllib.error
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(*t):print('@@',*t,flush=True)
part,n=sys.argv[1],sys.argv[2]
if part=='m':
    # 청약 공고와 경쟁률 수집을 실제 열쇠로 한 번 돌려 본다.
    if n!='1':sys.exit(0)
    for tool in ('auto/apply.py','auto/cmpet.py'):
        r=subprocess.run(['python3',tool],capture_output=True,text=True,timeout=540);show(tool,r.returncode,r.stdout[-600:],r.stderr[-300:].replace(os.environ.get('DATA_GO_KR_KEY','-'),'***'))
    shutil.copytree('app/nat/cmpet',O/'cmpet',dirs_exist_ok=True);shutil.copy('app/nat/apply.json',O/'apply.json')
else:
    # 어린이집, 유치원 자료의 안내 쪽을 받아 조건과 주소를 읽는다.
    def page(url):
        req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
        for turn in range(3):
            try:
                with urllib.request.urlopen(req,timeout=40) as r:return r.read().decode('utf-8','replace')
            except Exception as e:
                if turn==2:return 'ERR '+type(e).__name__
    for pk,kind in (('15101154','openapi'),('15101155','openapi'),('15083298','fileData'),('15037485','fileData'),('15036719','fileData'),('15096279','standard'),('15013108','standard'),('3065251','openapi'),('15057004','openapi')):
        t=page(f'https://www.data.go.kr/data/{pk}/{kind}.do');(O/f'{pk}.html').write_text(t)
        m=re.search(r'<title>([^<]*)',t);show(pk,len(t),(m[1].strip()[:60] if m else t[:60]))

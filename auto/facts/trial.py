import sys,json,re,os,html,urllib.parse
sys.path.insert(0,'auto/facts')
import collect as c
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(*t):print('@@',*t,flush=True)
for word in ('전국 유치원','유치원 현황','유치원 일반현황','전국 어린이집','어린이집 현황 전국','어린이집 기본정보','학원 교습소 전국','학원 및 교습소 정보'):
    for kind in ('FILE','STD','API'):
        try:
            p=c.get(f'{c.PORTAL}/tcs/dss/selectDataSetList.do?'+urllib.parse.urlencode(dict(keyword=word,dType=kind,perPage=20,currentPage=1,sort='')),2).decode('utf-8','replace')
        except Exception as e:show(word,kind,e);continue
        for m in re.finditer(r'/data/(\d+)/(\w+)\.do[^>]*>(.*?)</a>',p,re.S):
            t=re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',m[3]))).strip()
            if t:show(word,kind,m[1],m[2],t[:90])

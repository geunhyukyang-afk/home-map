import sys,json,re,os,csv,io,zipfile,collections,tempfile
sys.path.insert(0,'auto/facts')
import collect as c
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(*t):print(*t,flush=True)
u=c.newest('15083033')
with tempfile.TemporaryDirectory() as d:
    with zipfile.ZipFile(c.download('15083033',u,d+'/s.zip')) as z:
        n=collections.Counter();ex={};f=open(O/'edu.csv','w',newline='');w=csv.writer(f)
        for i in z.infolist():
            if not i.filename.lower().endswith('.csv'):continue
            for r in csv.DictReader(io.TextIOWrapper(z.open(i),'utf-8-sig')):
                nm=r['상호명']
                if r['상권업종대분류명'].startswith('교육') or re.search('어린이집|유치원',nm):
                    k=(r['상권업종대분류명'],r['상권업종중분류명'],r['상권업종소분류명']);n[k]+=1;ex.setdefault(k,[]);len(ex[k])<8 and ex[k].append(nm)
                    w.writerow([k[2],nm,r['지점명'],r['위도'],r['경도'],r['시군구코드'],r['도로명주소'],r['층정보']])
for k,v in n.most_common(60):show(v,k,ex[k])

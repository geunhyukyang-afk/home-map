import csv,io,json,os,re,sys,zipfile,collections,statistics
sys.path.insert(0,'auto/facts')
import collect as c
import urllib.request
try:c.opener.open(c.PORTAL+'/data/15083033/fileData.do',timeout=20).read()
except Exception as e:print('T blocked',e);raise SystemExit(1)
print('T reachable',flush=True)
for pk in ('15125044','15083092','15146873','15056910','15052097','15045882'):
    for kind in ('fileData','openapi'):
        try:
            p=c.get(f'{c.PORTAL}/data/{pk}/{kind}.do',2).decode('utf-8','replace')
            if len(p)<3000:continue
            t=re.search(r'<title>([^<]*)',p);print('T',pk,kind,(t and t[1] or '').strip()[:80],'| 제한없음',c.FREE in p,'|',re.findall(r"fn_fileDataDown\([^)]*\)",p)[:2],'|',re.findall(r'https?://[^"\'<> ]*(?:vworld|nsdi|eum)[^"\'<> ]*',p)[:4])
        except Exception as e:print('T',pk,kind,e)
pk='15083033'
try:
    u=c.newest(pk);c.download(pk,u,'/tmp/s.zip');print('T shops',u,os.path.getsize('/tmp/s.zip'))
    z=zipfile.ZipFile('/tmp/s.zip');print([(i.filename.encode('cp437','ignore').decode('euc-kr','replace') if not i.flag_bits&0x800 else i.filename,i.file_size) for i in z.infolist()][:4],len(z.infolist()))
    pts=collections.defaultdict(list);n=0;head=None
    for i in z.infolist():
        if not i.filename.lower().endswith('.csv'):continue
        r=csv.DictReader(io.TextIOWrapper(z.open(i),'utf-8-sig',errors='replace'))
        if head is None:head=r.fieldnames;print(head)
        for row in r:
            n+=1
            try:pts[row['지번코드']].append((float(row['위도']),float(row['경도'])))
            except (KeyError,ValueError):pass
    print('T rows',n,'lots',len(pts))
    os.makedirs('out',exist_ok=True)
    with open('out/shops.csv','w') as f:
        for k,v in pts.items():
            la=statistics.median(a for a,_ in v);lo=statistics.median(b for _,b in v)
            f.write(f'{k},{la:.6f},{lo:.6f},{len(v)},{max(max(a for a,_ in v)-min(a for a,_ in v),max(b for _,b in v)-min(b for _,b in v)):.5f}\n')
except Exception as e:
    import traceback;traceback.print_exc()

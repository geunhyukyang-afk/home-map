import sys,os,json,re,urllib.parse
sys.path.insert(0,'auto/facts')
import collect as c,build
N=os.environ['N']
try:c.opener.open(c.PORTAL+'/data/15013205/standard.do',timeout=20).read()
except Exception as e:print('T blocked',e);raise SystemExit(1)
os.makedirs('out')
import concurrent.futures as cf
ids={'1':list(range(15041160,15041175))+list(range(15041296,15041340)),'2':list(range(15041480,15041500))+list(range(15041340,15041370)),
 '3':list(range(15041140,15041160))+list(range(15041175,15041200)),'4':list(range(15041500,15041530))}[N]
def one(pk):
    try:
        p=c.get(f'{c.PORTAL}/data/{pk}/fileData.do',2).decode('utf-8','replace');t=re.search(r'<title>([^<|]*)',p)[1].strip()
        if '역위치' not in t.replace(' ',''):return pk,t,None
        r=build.table(c.download(str(pk),c.newest(str(pk))));print('T',pk,t,len(r),list(r[0]),flush=True);return pk,t,r
    except Exception as e:return pk,type(e).__name__+str(e)[:80],None
S={}
with cf.ThreadPoolExecutor(4) as ex:
    for pk,t,r in ex.map(one,ids):
        if r:S[pk]=[t,r]
        else:print('T -',pk,t,flush=True)
json.dump(S,open(f'out/st{N}.json','w'),ensure_ascii=False)

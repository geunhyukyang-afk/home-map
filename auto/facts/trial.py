import sys,os,pickle
sys.path.insert(0,'auto/facts')
import collect as c,spots
try:c.opener.open(c.PORTAL+'/data/15083033/fileData.do',timeout=20).read()
except Exception as e:print('T blocked',e);raise SystemExit(1)
u=c.newest('15083033');c.download('15083033',u,'/tmp/s.zip')
r=spots.read('/tmp/s.zip');print('T',u,r[2],len(r[0]),len(r[1]),flush=True)
import json,gzip
os.makedirs('out')
json.dump([r[0],[[k,[[*n,*p] for n,p in v.items()]] for k,v in r[1].items()]],open('out/r.json','w'))

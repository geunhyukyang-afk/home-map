import sys,os,shutil
sys.path.insert(0,'auto/facts')
import collect as c
try:c.opener.open(c.PORTAL+'/data/15013205/standard.do',timeout=20).read()
except Exception as e:print('T blocked',e);raise SystemExit(1)
r=c.Run();r.step('T 인구',r.population);r.index.get('spots',{}).pop('edition',None);r.step('T 위치',r.spots)
os.makedirs('out');shutil.copytree('app/facts/spots','out/spots')
for f in('stations.json','index.json'):
    if os.path.exists('app/facts/'+f):shutil.copy('app/facts/'+f,'out')

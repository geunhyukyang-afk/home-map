import sys,os,json,re,urllib.parse
sys.path.insert(0,'auto/facts')
import collect as c,build
N=os.environ['N']
try:c.opener.open(c.PORTAL+'/data/15013205/standard.do',timeout=20).read()
except Exception as e:print('T blocked',e);raise SystemExit(1)
os.makedirs('out')
pk='15013205';p=c.get(f'{c.PORTAL}/data/{pk}/standard.do').decode('utf-8','replace');print('T lic',c.FREE in p,[re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',x))[:300] for x in re.findall(r'이용허락[\s\S]{0,500}',p)][:3])
t0=json.loads(c.get(f'{c.PORTAL}/download/columList.json?pk={pk}&ext=CSV'));v=t0['tableVO']
q=urllib.parse.urlencode(dict(publicDataPk=pk,colNmList=v['colNmList'],totalCount=t0['totalCount'],svcTableNm=v['svcTableNm'],perPage=10000,page=1),doseq=True)
r=json.loads(c.get(f'{c.PORTAL}/download/standard.json?{q}'));print('T',len(r),r[0]);json.dump(r,open('out/std.json','w'),ensure_ascii=False)

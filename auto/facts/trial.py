import sys,os,json,re,urllib.parse
sys.path.insert(0,'auto/facts')
import collect as c,build
N=os.environ['N']
try:c.opener.open(c.PORTAL+'/data/15013205/standard.do',timeout=20).read()
except Exception as e:print('T blocked',e);raise SystemExit(1)
os.makedirs('out')
G={'1':['15013205','15114136','15013115','15012892','15012896'],'2':['15017320'],'3':['15013094','15012891'],'4':[]}[N]
for pk in G:
    try:
        p=c.get(f'{c.PORTAL}/data/{pk}/standard.do',2).decode('utf-8','replace');t=re.search(r'<title>([^<]*)',p)[1].strip()
        lic=re.findall(r'이용허락범위[^<]{0,30}(?:<[^>]*>\s*)*([^<]{0,60})',p)[:3]
        t0=json.loads(c.get(f'{c.PORTAL}/download/columList.json?pk={pk}&ext=CSV'));v=t0['tableVO'];tot=int(t0['totalCount']);print('T',pk,t,tot,'자유',c.FREE in p,lic,v['colNmList'],flush=True)
        rows=[]
        for page in range(1,tot//10000+2):
            q=urllib.parse.urlencode(dict(publicDataPk=pk,colNmList=v['colNmList'],totalCount=tot,svcTableNm=v['svcTableNm'],perPage=10000,page=page),doseq=True)
            r=json.loads(c.get(f'{c.PORTAL}/download/standard.json?{q}'))
            if page==1:print('T first',json.dumps(r[0],ensure_ascii=False)[:900],flush=True)
            if pk!='15013205':
                ks=[k for k in r[0] if re.search('ADDR|ADRES|LNMADR|RDNMADR|LATITUDE|LONGITUDE|LAT$|LOT$|RN_|DATE',k)]
                r=[{k:x.get(k) for k in ks} for x in r]
            rows+=r
        json.dump(rows,open(f'out/{pk}.json','w'),ensure_ascii=False);print('T got',pk,len(rows),flush=True)
    except Exception as e:print('T',pk,type(e).__name__,str(e)[:200],flush=True)
if N=='4':
    for pk in ('15067652','15127532','15041300','15041301'):
        try:
            u=c.newest(pk);d=c.download(pk,u);open(f'out/{pk}.csv','wb').write(d)
            r=build.table(d);print('T',pk,len(r),json.dumps(r[0],ensure_ascii=False)[:500],flush=True)
        except Exception as e:print('T',pk,type(e).__name__,str(e)[:200],flush=True)

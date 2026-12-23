import sys,os,json,re,urllib.parse
sys.path.insert(0,'auto/facts')
import collect as c,build
N=os.environ['N']
try:c.opener.open(c.PORTAL+'/data/15013205/standard.do',timeout=20).read()
except Exception as e:print('T blocked',e);raise SystemExit(1)
os.makedirs('out')
if N in '12':
    pk='15013094';t0=json.loads(c.get(f'{c.PORTAL}/download/columList.json?pk={pk}&ext=CSV'));v=t0['tableVO'];print('T head',{k:x for k,x in t0.items() if k!='tableVO'},flush=True);rows=[]
    for page in range(1,120):
        q=urllib.parse.urlencode(dict(publicDataPk=pk,colNmList=v['colNmList'],totalCount=t0['totalCount'],svcTableNm=v['svcTableNm'],perPage=10000,page=page),doseq=True)
        r=json.loads(c.get(f'{c.PORTAL}/download/standard.json?{q}'))
        if not r:break
        rows+=[[x.get('LNMADR'),x.get('RDNMADR'),x.get('LATITUDE'),x.get('LONGITUDE'),x.get('REFERENCE_DATE')] for x in r]
        if page%5==1:print('T',page,len(rows),r[0]['INSTT_NM'],flush=True)
        if len(r)<10000:break
    json.dump(rows,open('out/cctv.json','w'),ensure_ascii=False);print('T got',len(rows),len({tuple(map(str,x)) for x in rows}))
else:
    found={}
    for word in ('역위치','국가철도공단 역위치','철도 역위치 노선'):
        for page in (1,2,3):
            try:p=c.get(f'{c.PORTAL}/tcs/dss/selectDataSetList.do?'+urllib.parse.urlencode(dict(dType='FILE',keyword=word,currentPage=page,perPage=50)),2).decode('utf-8','replace')
            except Exception as e:print('T',word,page,e);continue
            for pk,t in re.findall(r'href="/data/(\d+)/fileData\.do[^"]*"[^>]*>(.*?)</a>',p,re.S):
                t=re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',t)).strip()
                if '역위치' in t.replace(' ',''):found[pk]=t
    print('T',len(found),found,flush=True);S={}
    for pk,t in found.items():
        try:
            r=build.table(c.download(pk,c.newest(pk)));S[pk]=[t,r];print('T',pk,t,len(r),list(r[0]),flush=True)
        except Exception as e:print('T',pk,t,type(e).__name__,str(e)[:100],flush=True)
    json.dump(S,open('out/st.json','w'),ensure_ascii=False)

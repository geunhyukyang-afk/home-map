import sys,os,json,re,urllib.parse
sys.path.insert(0,'auto/facts')
import collect as c,build
N=os.environ['N']
try:c.opener.open(c.PORTAL+'/data/15013205/standard.do',timeout=20).read()
except Exception as e:print('T blocked',e);raise SystemExit(1)
os.makedirs('out')
S={}
for pk in ('15066707','15127532','15050408','15043686','15083331'):
    try:
        p=c.get(f'{c.PORTAL}/data/{pk}/fileData.do',2).decode('utf-8','replace');print('T lic',pk,c.FREE in p,re.findall(r'이용허락범위[\s\S]{0,200}?<td[^>]*>([\s\S]{0,120}?)</td>',p)[:1],flush=True)
        d=c.download(pk,re.search(r"fn_fileDataDown\('%s', '(uddi:[^']+)'"%pk,p)[1]);open(f'out/{pk}.bin','wb').write(d);r=build.table(d);S[pk]=r;print('T',pk,len(r),json.dumps(r[0],ensure_ascii=False)[:400],flush=True)
    except Exception as e:print('T',pk,type(e).__name__,str(e)[:100],flush=True)
json.dump(S,open('out/more.json','w'),ensure_ascii=False)

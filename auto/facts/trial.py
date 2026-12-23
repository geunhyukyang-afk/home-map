import sys,io,csv,json,re,zipfile,collections,urllib.parse,urllib.request,os,time
sys.path.insert(0,'auto/facts')
import collect as c
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(t):print(t,flush=True)
c.get(c.PORTAL+'/data/15067528/fileData.do',1)
part=sys.argv[1]
def meta(pk,kind='fileData'):
    try:p=c.get(f'{c.PORTAL}/data/{pk}/{kind}.do').decode('utf-8','replace')
    except Exception as e:return show(f'{pk} {e}')
    t=re.search(r'<title>(.*?)</title>',p,re.S);txt=re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',p))
    i=txt.find('이용허락범위');show(f'## {pk} {t and t[1].strip()} | free={c.FREE in p} | {txt[i:i+120]} | uddi={re.findall(r"uddi:[0-9a-f-]+",p)[:1]}')
if part=='meta':
    for pk in '15051059 15051057 15067528 3039714 15073269 15044720 15045034 15044979 15106660 15044984 15154948 15155170 15159032 15124490 15166540 15168152 15064198 15148067 15068100 15162142 15151920 15063273'.split():meta(pk)
    for pk in '15012890 15155664 15013108 15012892 15013117'.split():meta(pk,'standard')
if part=='files':
    for pk in ('15067528','15051059','3039714'):
        try:
            p=c.download(pk,c.newest(pk) if pk!='15051059' else re.search(r"fn_fileDataDown\('%s', '(uddi:[^']+)'"%pk,c.get(f'{c.PORTAL}/data/{pk}/fileData.do').decode())[1],O/f'{pk}.bin')
            b=open(p,'rb').read(4);show(f'{pk} {os.path.getsize(p)} {b}')
            if b[:2]==b'PK':
                z=zipfile.ZipFile(p)
                for i in z.infolist():
                    n=i.filename
                    try:n=n.encode('cp437').decode('cp949')
                    except Exception:pass
                    show(f'  {n} {i.file_size}')
        except Exception as e:show(f'{pk} {type(e).__name__} {str(e)[:200]}')
    try:
        r=c.standard('15012890');json.dump(r,open(O/'parks.json','w'),ensure_ascii=False);show(f'parks {len(r)} {r[0]}')
    except Exception as e:show(f'parks {e}')
if part=='shops':
    p=c.download('15083033',c.newest('15083033'),O/'s.zip');n=collections.Counter()
    keep=csv.writer(open(O/'shops.csv','w',newline=''))
    with zipfile.ZipFile(p) as z:
        for i in z.infolist():
            if not i.filename.lower().endswith('.csv'):continue
            with z.open(i) as f:
                for r in csv.DictReader(io.TextIOWrapper(f,'utf-8-sig')):
                    k=(r['상권업종대분류명'],r['상권업종중분류명'],r['상권업종소분류명']);n[k]+=1
                    if k[0]=='보건의료' or re.search('편의점|슈퍼|마트|백화점|약국|종합 ?소매|할인|유치원|어린이집',k[2]+k[1]):keep.writerow([k[2],r['상호명'],r['지점명'],r['위도'],r['경도'],r['시군구코드']])
    os.remove(p)
    for k,v in sorted(n.items()):show(f'{v} {k}')
if part=='api':
    key=urllib.parse.unquote(os.environ['DATA_GO_KR_KEY'].strip())
    def api(path,**p):
        for i in range(5):
            try:
                with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+path+'?'+urllib.parse.urlencode(dict(p,serviceKey=key,_type='json')),timeout=15) as r:return json.loads(r.read())['response']['body']
            except urllib.error.HTTPError as e:show(f'HTTP {e.code}');return
            except Exception as e:show(type(e).__name__);time.sleep(1+i)
    t=time.time()
    b=api('BldRgstHubService/getBrTitleInfo',sigunguCd='11500',bjdongCd='10300',numOfRows=100,pageNo=1);show(f'{time.time()-t:.1f}s {b and b["totalCount"]}')
    if b:
        it=b['items']['item'];show(len(it));show(json.dumps(it[0],ensure_ascii=False));json.dump(it,open(O/'title.json','w'),ensure_ascii=False)
        t=time.time();b=api('BldRgstHubService/getBrTitleInfo',sigunguCd='11500',bjdongCd='10300',numOfRows=1000,pageNo=1);show(f'1000 -> {len(b["items"]["item"])} {time.time()-t:.1f}s')
    k=api('AptListService4/getTotalAptList4',pageNo=9,numOfRows=20)['items'];L=[]
    for n in k[:12]:L.append([api('AptBasisInfoServiceV6/'+o,kaptCode=n['kaptCode'])['item'] for o in ('getAphusBassInfoV6','getAphusDtlInfoV6')])
    json.dump(L,open(O/'kapt.json','w'),ensure_ascii=False)
    for u in ('https://www.hub.go.kr/portal/opn/lps/idx-lgcpt-pvsn-srvc-list.do',):
        try:show(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',c.get(u,1).decode()))[:1500])
        except Exception as e:show(str(e))

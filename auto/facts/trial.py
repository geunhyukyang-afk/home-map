import sys,json,re,os,time,urllib.parse,urllib.request,urllib.error,collections
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(*t):print('@@',*t,flush=True)
part,n=sys.argv[1],int(sys.argv[2])
KEY=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
def page(url,data=None,timeout=60):
    req=urllib.request.Request(url,data,headers={'User-Agent':'Mozilla/5.0','Accept-Language':'ko'})
    for turn in range(3):
        try:
            with urllib.request.urlopen(req,timeout=timeout) as r:return r.read()
        except Exception as e:
            if turn==2:return ('ERR '+type(e).__name__+' '+str(getattr(e,'code',''))).encode()
            time.sleep(3)
if part=='kg':
    # 유치원알리미가 이 기계에서도 열리는지, 전국 자료가 한 번에 오는지 본다.
    base='https://e-childschoolinfo.moe.go.kr'
    t=page(base+'/openData.do');show('화면',len(t),b'new_img_opentype01' in t,t[:40])
    times=re.findall(rb'<option[^>]*value="(20\d{3})"',t);show('차수',[x.decode() for x in times[:4]])
    if times:
        top=max(times).decode();g=page(f'{base}/gongsi/{top}/findGongsiList.do');show('항목',g[:300].decode('utf-8','replace'))
        q=urllib.parse.urlencode(dict(combineSidoName='전체 시/도',combineSidoCode='99',timingListCode=top,gongsiListCode='05',ExcelCsv='3'))
        a=time.time();d=page(base+'/download/getTotalOpenData.do?'+q,timeout=120);show('전국',len(d),round(time.time()-a,1),d[:60].decode('utf-8','replace'))
        try:
            j=json.loads(d.decode('utf-8-sig'));show('줄',len(j['body']),len(j['header']))
        except Exception as e:show('읽기 실패',type(e).__name__)
elif part=='cc':
    for name,url in (('list','https://info.childcare.go.kr/info/oais/openapi/OpenApiSlL.jsp'),('intro','https://info.childcare.go.kr/info/oais/introduction/Intro.jsp'),('policy','https://info.childcare.go.kr/info/oais/introduction/Policy.jsp'),
        ('guide','https://info.childcare.go.kr/info/oais/guide/Development.jsp'),('terms','https://info.childcare.go.kr/info/common/agreeUtili.jsp'),('unified','https://www.childinfo.go.kr/'),('unified2','https://www.childinfo.go.kr/main.jsp')):
        t=page(url);(O/f'{name}.html').write_bytes(t);show(name,len(t),t[:50])
elif part=='dup':
    # 같은 날, 같은 층, 같은 값으로 두 번 넘게 적힌 거래가 원본에도 그렇게 있는지 본다.
    def trades(path,key,cd,ym):
        out=[];pg=1
        while True:
            q=urllib.parse.urlencode(dict(serviceKey=key,LAWD_CD=cd,DEAL_YMD=ym,numOfRows=1000,pageNo=pg))
            try:
                with urllib.request.urlopen('https://apis.data.go.kr/1613000/'+path+'?'+q,timeout=30) as r:root=ET.fromstring(r.read())
            except Exception as e:show('못 받음',path.split('/')[0],cd,ym,type(e).__name__,getattr(e,'code',''));return out
            items=root.findall('.//item');out+=[{c.tag:(c.text or '').strip() for c in it} for it in items]
            total=int(root.findtext('.//totalCount') or 0)
            if len(out)>=total or not items:return out
            pg+=1
    K=lambda *names:next((urllib.parse.unquote(os.getenv(k,'').strip()) for k in names if os.getenv(k,'').strip()),KEY)
    jobs=[('apt','RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade',K('TRADE_KEY'),'11440','202512','aptNm','마포자이더센트리지'),
          ('apt','RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade',K('TRADE_KEY'),'11350','202512','aptNm','광운대역현대프라힐스'),
          ('apt','RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade',K('TRADE_KEY'),'11440','202605','aptNm','우성'),
          ('offi','RTMSDataSvcOffiTrade/getRTMSDataSvcOffiTrade',K('OFFICETEL_KEY'),'11500','202612','offiNm','미래세움'),
          ('offi','RTMSDataSvcOffiTrade/getRTMSDataSvcOffiTrade',K('OFFICETEL_KEY'),'11470','202611','offiNm','현대월드타워'),
          ('villa','RTMSDataSvcRHTrade2/getRTMSDataSvcRHTrade2',K('VILLA_KEY'),'11650','202609','mhouseNm','텔코빌'),
          ('villa','RTMSDataSvcRHTrade2/getRTMSDataSvcRHTrade2',K('VILLA_KEY'),'11440','202609','mhouseNm','한강하우스')]
    res={}
    for kind,path,key,cd,ym,field,word in jobs:
        rows=trades(path,key,cd,ym);hit=[r for r in rows if word in r.get(field,'')]
        res[f'{kind}-{cd}-{ym}-{word}']=hit
        same=collections.Counter((r.get('dealDay'),r.get('floor'),r.get('dealAmount'),r.get('excluUseAr')) for r in hit)
        show(kind,cd,ym,word,'전체',len(rows),'이 집',len(hit),'겹침',{str(k):v for k,v in same.items() if v>1})
        # 구 전체에서 모든 칸이 똑같은 줄이 몇 개인지도 센다.
        whole=collections.Counter(json.dumps(r,ensure_ascii=False,sort_keys=True) for r in rows)
        show('  모든 칸이 같은 줄',sum(v-1 for v in whole.values() if v>1),'/',len(rows))
    (O/'dup.json').write_text(json.dumps(res,ensure_ascii=False,indent=1))
elif part=='kapt':
    # 단지 기본 정보 API가 홈페이지, 버스, 지하철 값을 어떻게 적어 주는지 여러 단지로 본다.
    def api(path,**p):
        url='https://apis.data.go.kr/1613000/'+path+'?'+urllib.parse.urlencode(dict(p,serviceKey=KEY))
        for i in range(4):
            try:
                with urllib.request.urlopen(url,timeout=15) as r:doc=json.loads(r.read())['response']
                if doc['header']['resultCode']!='00':return {'x':doc['header']['resultCode']}
                return doc['body'].get('item') or {}
            except urllib.error.HTTPError as e:
                if e.code in (401,403,429):return {'x':'HTTP %d'%e.code}
            except Exception:pass
            time.sleep(.5+i)
        return {'x':'no answer'}
    codes=sorted(r['k'] for f in Path('app/facts/managed').glob('*.json') for r in json.loads(f.read_text()))
    codes=sorted(codes,key=lambda k:k[::-1])[n-1::3][:130]
    a=time.time()
    def one(k):
        b=api('AptBasisInfoServiceV6/getAphusBassInfoV6',kaptCode=k);d=api('AptBasisInfoServiceV6/getAphusDtlInfoV6',kaptCode=k)
        return dict(k=k,n=b.get('kaptName'),url=b.get('kaptUrl'),bx=b.get('x'),dx=d.get('x'),bus=d.get('kaptdWtimebus'),line=d.get('subwayLine'),stn=d.get('subwayStation'),sub=d.get('kaptdWtimesub'),
            conv=d.get('convenientFacility'),edu=d.get('educationFacility'),keys=sorted(set(b)|set(d)))
    with ThreadPoolExecutor(4) as pool:got=list(pool.map(one,codes))
    show('걸린 시간',round(time.time()-a,1),'곳',len(got),'오류',collections.Counter((g['bx'],g['dx']) for g in got if g['bx'] or g['dx']))
    for f in ('bus','sub','line'):show(f,collections.Counter(g[f] for g in got).most_common(14))
    show('홈페이지 있음',sum(1 for g in got if (g['url'] or '').strip()),[g['url'] for g in got if (g['url'] or '').strip()][:12])
    show('역 이름 있음',sum(1 for g in got if (g['stn'] or '').strip()),[g['stn'] for g in got if (g['stn'] or '').strip()][:12])
    (O/f'kapt{n}.json').write_text(json.dumps(got,ensure_ascii=False))
elif part=='cc2':
    # 어린이집정보공개포털의 자료별 상세 화면(신청 단추, 내려받는 방법)을 받아 읽는다.
    import http.cookiejar
    op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def ask(url,form=None):
        req=urllib.request.Request(url,urllib.parse.urlencode(form).encode() if form else None,headers={'User-Agent':'Mozilla/5.0','Accept-Language':'ko','Referer':'https://info.childcare.go.kr/info/oais/openapi/OpenApiSlL.jsp'})
        try:
            with op.open(req,timeout=40) as r:return r.read()
        except Exception as e:return ('ERR '+type(e).__name__+' '+str(getattr(e,'code',''))).encode()
    ask('https://info.childcare.go.kr/info/oais/openapi/OpenApiSlL.jsp')
    for seq in ('84','82','79','63','62'):
        t=ask('https://info.childcare.go.kr/info/oais/openapi/OpenApiInfoSl.jsp',dict(flag='VIEW',total='42',offset='',limit='10',serviceType='',serviceName='',svcseq=seq,appdiv=''))
        (O/f'view{seq}.html').write_bytes(t);show(seq,len(t),t[:40])
elif part=='office':
    # 관리사무소가 적은 홈페이지와 걷는 시간을 실제로 받아 첫 자료를 만든다.
    sys.path.insert(0,'auto/facts');import office
    where={r['k']:f.stem for f in sorted(Path('app/facts/managed').glob('*.json')) for r in json.loads(f.read_text())}
    have={k for f in Path('app/facts/office').glob('*.json') for k in json.loads(f.read_text())}
    todo=sorted((k for k in where if k not in have),key=lambda k:k[::-1]);work=todo[n-1::4][:1000]
    a=time.time();got,why=office.gather(office.caller(KEY),work,'2612',1500)
    show('곳',len(got),'/',len(work),'걸린 시간',round(time.time()-a),'못 받은 까닭',why)
    show('홈페이지',sum(1 for r in got.values() if len(r)>1 and r[1]),'버스',sum(1 for r in got.values() if len(r)>2 and r[2]),'지하철',sum(1 for r in got.values() if len(r)>3 and r[3]))
    (O/f'office{n}.json').write_text(json.dumps(got,ensure_ascii=False,separators=(',',':')))

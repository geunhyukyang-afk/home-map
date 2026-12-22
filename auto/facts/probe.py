"""Which free public sources answer: with the registered key, and as keyless file downloads. Prints statuses, never the key."""
import os,re,json,urllib.request,urllib.parse,urllib.error,http.cookiejar
KEY=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
opener.addheaders=[('User-Agent','Mozilla/5.0'),('Accept-Language','ko')]
def get(url,limit=3000000,timeout=25):
    try:
        with opener.open(url,timeout=timeout) as r:return r.status,dict(r.headers),r.read(limit)
    except urllib.error.HTTPError as e:return e.code,{},e.read(2000)
    except Exception as e:return type(e).__name__,{},b''
def clean(b,n=350):
    t=b.decode('utf-8','replace').replace(KEY,'KEY').replace(urllib.parse.quote(KEY,safe=''),'KEY') if KEY else b.decode('utf-8','replace')
    return re.sub(r'\s+',' ',t)[:n]
A='https://apis.data.go.kr/'
O='https://api.odcloud.kr/api/'
APIS={
 '단지목록4':(A+'1613000/AptListService4/getTotalAptList4',dict(pageNo=1,numOfRows=1)),
 '단지목록3':(A+'1613000/AptListService3/getTotalAptList3',dict(pageNo=1,numOfRows=1)),
 '단지기본6':(A+'1613000/AptBasisInfoServiceV6/getAphusBassInfoV6',dict(kaptCode='A10027875')),
 '건축물대장':(A+'1613000/BldRgstHubService/getBrTitleInfo',dict(sigunguCd='41133',bjdongCd='10300',numOfRows=1,pageNo=1)),
 '학교위치':('https://api.data.go.kr/openapi/tn_pubr_public_elesch_mskul_lc_api',dict(pageNo=1,numOfRows=1,type='json')),
 '인구 법정동':(A+'1741000/stdgPpltnHhStus/selectStdgPpltnHhStus',dict(stdgCd='1111010100',srchFrYm='202611',srchToYm='202611',lv=3,regSeCd=1,type='JSON',numOfRows=1,pageNo=1)),
 '단지식별 기본':(O+'15106861/v1/uddi:46a20910-19aa-462e-ba09-e897b77d0e76',dict(page=1,perPage=1)),
 '단지식별 동':(O+'AptIdInfoSvc/v1/getDongInfo',dict(page=1,perPage=1)),
 '입주예정':(O+'15111714/v1/uddi:0b257760-ac19-4841-adb4-b38b4d153397',dict(page=1,perPage=1)),
 '인구 파일':(O+'15099158/v1/uddi:5bde9de1-d840-4c55-baf7-e24fdd7a4dc0',dict(page=1,perPage=1)),
}
for n,(u,p) in APIS.items():
    s,h,b=get(u+'?'+urllib.parse.urlencode(dict(p,serviceKey=KEY)))
    print('API',n,s,clean(b),flush=True)
for pk in ('15106861','15111714','15099158','15073269'):
    s,h,b=get(f'https://www.data.go.kr/data/{pk}/fileData.do')
    t=b.decode('utf-8','replace')
    print('PAGE',pk,s,len(b),'이용허락범위 제한 없음' in t,flush=True)
    m=re.search(r"uddi:[0-9a-f-]{36}(?:_\d+)?",t)
    print('  calls',sorted(set(re.findall(r"fn_\w*[dD]own\w*\([^)]{0,140}\)",t)))[:6],sorted(set(re.findall(r'"contentUrl"\s*:\s*"([^"]+)"',t)))[:3])
    if m:
        s,h,b=get('https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?'+urllib.parse.urlencode(dict(publicDataPk=pk,publicDataDetailPk=m[0])))
        print('  meta',s,clean(b,900))
s,h,b=get('https://www.data.go.kr/data/15021148/standard.do');t=b.decode('utf-8','replace')
print('STD',s,len(b),sorted(set(re.findall(r"[\w/.]*(?:[dD]ownload|DownLoad)[\w/.?=&]*",t)))[:40],sorted(set(re.findall(r"fn_\w+\([^)]{0,140}\)",t)))[:20])
for u in ('https://stat.molit.go.kr/portal/cate/statView.do?hRsId=32&hFormId=2082','https://stat.molit.go.kr/portal/openapi/main.do'):
    s,h,b=get(u);t=b.decode('utf-8','replace');print('MOLIT',u,s,len(b),sorted(set(re.findall(r"[\w/.]*(?:[dD]ownload|[eE]xcel)[\w/.?=&]*",t)))[:30])

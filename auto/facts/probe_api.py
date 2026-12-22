import os,json,sys,urllib.request,urllib.parse,urllib.error,re
sys.path.insert(0,'auto')
from pathlib import Path
from paging import parse
KEY=urllib.parse.unquote(os.environ['DATA_GO_KR_KEY'].strip());D=Path('probe_out');D.mkdir(exist_ok=True)
for cd in '11110 11470 28290 41273 41593 41595 41597 43111'.split():
    r=[]
    for s in('RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade','RTMSDataSvcRHTrade2/getRTMSDataSvcRHTrade2'):
        try:r.append(parse(urllib.request.urlopen('https://apis.data.go.kr/1613000/'+s+'?'+urllib.parse.urlencode(dict(serviceKey=KEY,LAWD_CD=cd,DEAL_YMD='202610',numOfRows=1,pageNo=1)),timeout=25).read())[1])
        except Exception as e:r.append(type(e).__name__)
    print('TRADE',cd,'202610',r,flush=True)
def g(u):
    try:return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read()
    except Exception as e:print('fail',u[:70],type(e).__name__,flush=True);return b''
b=g('https://www.data.go.kr/download/columList.json?pk=15021148&ext=CSV');(D/'std_col.json').write_bytes(b)
if b:
    h=json.loads(b);t=h['tableVO'];p=dict(colNmList=t['colNmList'],totalCount=h['totalCount'],svcTableNm=t['svcTableNm'],perPage=10000,page=1)
    b=g('https://www.data.go.kr/download/standard.json?publicDataPk=15021148&'+urllib.parse.urlencode(p,doseq=True));(D/'std_1.json').write_bytes(b);print('std',h['totalCount'],len(b))
b=g('https://stat.molit.go.kr/portal/stat/columns.do?formId=2082&styleNum=128');(D/'m_col.json').write_bytes(b)
b=g('https://stat.molit.go.kr/portal/stat/data.do?formId=2082&styleNum=128&apprYn=Y&startDate=202609&endDate=202611');(D/'m_data.json').write_bytes(b);print('molit',len(b))

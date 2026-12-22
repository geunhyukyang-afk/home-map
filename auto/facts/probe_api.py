import os,json,urllib.request,urllib.parse,urllib.error,time
from pathlib import Path
KEY=urllib.parse.unquote(os.environ['DATA_GO_KR_KEY'].strip());D=Path('probe_out');D.mkdir(exist_ok=True)
def call(path,**p):
    u='https://apis.data.go.kr/1613000/'+path+'?'+urllib.parse.urlencode(dict(p,serviceKey=KEY))
    try:
        with urllib.request.urlopen(u,timeout=30) as r:return r.read().decode()
    except urllib.error.HTTPError as e:return 'HTTP %s '%e.code+e.read(500).decode('utf-8','replace').replace(KEY,'KEY')
    except Exception as e:return type(e).__name__
rows=[];page=1
while True:
    t=call('AptListService4/getTotalAptList4',pageNo=page,numOfRows=1000)
    try:b=json.loads(t)['response']['body']
    except Exception:print('list stop',page,t[:200]);break
    rows+=b['items'];page+=1
    if len(rows)>=b['totalCount'] or not b['items']:break
(D/'list.json').write_text(json.dumps(rows,ensure_ascii=False));print('list',len(rows))
out={}
for r in rows[::2500]:
    k=r['kaptCode'];out[k]=[call('AptBasisInfoServiceV6/getAphusBassInfoV6',kaptCode=k),call('AptBasisInfoServiceV6/getAphusDtlInfoV6',kaptCode=k)]
out['bld_dong']=call('BldRgstHubService/getBrTitleInfo',sigunguCd='41133',bjdongCd='10300',numOfRows=100,pageNo=1,_type='json')
out['bld_recap']=call('BldRgstHubService/getBrRecapTitleInfo',sigunguCd='41133',bjdongCd='10300',numOfRows=100,pageNo=1,_type='json')
(D/'samples.json').write_text(json.dumps(out,ensure_ascii=False))

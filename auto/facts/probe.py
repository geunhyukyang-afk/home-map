"""임시: 응답 모양만 본다. 열쇠와 요청 주소는 적지 않는다."""
import json,os,urllib.request,urllib.parse,urllib.error,glob
key=os.environ['DATA_GO_KR_KEY'].strip()
def get(path,**q):
    url='https://apis.data.go.kr/1613000/'+path+'?'+urllib.parse.urlencode(dict(q,serviceKey=key,_type='json'))
    try:
        with urllib.request.urlopen(url,timeout=20) as r:return r.status,r.read(4000).decode('utf-8','replace')
    except urllib.error.HTTPError as e:return e.code,e.read(300).decode('utf-8','replace').replace(key,'***')
    except Exception as e:return 0,type(e).__name__
codes=[r['k'] for f in ('app/facts/managed/11650.json','app/facts/managed/41135.json') for r in json.load(open(f))][:400:100]
SKIP=('tel','fax','mgr','email','url','name','addr')
for c in codes:
    for p in ('AptBasisInfoServiceV6/getAphusBassInfoV6','AptBasisInfoServiceV6/getAphusDtlInfoV6'):
        s,t=get(p,kaptCode=c)
        try:
            item=json.loads(t)['response']['body']['item']
            print('응답',p.split('/')[1],s,{k:v for k,v in item.items() if not any(w in k.lower() for w in SKIP)})
        except Exception:print('응답',p,s,t[:200].replace('\n',' '))
c=codes[0]
for p in ('AptMaintMngHistServiceV1/getAphusMaintMngHist','AptMntncHistServiceV1/getAphusMntncHist','AptMaintenanceHistoryServiceV1/getAphusMaintenanceHistory','AptRepairsHistServiceV1/getAphusRepairsHist',
          'AptMaintMngHistService/getHsmpMntMngHistryList','AptMntMngHistService/getMntMngHistList','AptIndvdlzManageCostServiceV2/getHsmpHeatCostInfoV2','AptCmnuseManageCostServiceV2/getHsmpDisinfectionCostInfoV2','AptRepairsCostServiceV2/getHsmpLongTermRepairReserveInfoV2','AptRepairsCostServiceV2/getHsmpMonthRetalFeeInfoV2'):
    s,t=get(p,kaptCode=c,searchDate='202610')
    print('시험',p,s,t[:500].replace('\n',' '))

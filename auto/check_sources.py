"""Read-only, opt-in public data checks. Report statuses, never URLs, keys or records."""
import json,os,re,urllib.request,urllib.parse,urllib.error
from datetime import timedelta
from fetch import KST,datetime,URL
from paging import parse,ProviderError,validate_trades

SERVICES=[
 ('아파트 매매','TRADE_KEY',URL['x']),
 ('연립·다세대 매매','VILLA_KEY',URL['xv']),
 ('오피스텔 매매','OFFICETEL_KEY','RTMSDataSvcOffiTrade/getRTMSDataSvcOffiTrade'),
 ('분양권 전매','RIGHTS_KEY','RTMSDataSvcSilvTrade/getRTMSDataSvcSilvTrade'),
 ('아파트 전월세','RENT_KEY','RTMSDataSvcAptRent/getRTMSDataSvcAptRent'),
 ('연립·다세대 전월세','VILLA_RENT_KEY','RTMSDataSvcRHRent/getRTMSDataSvcRHRent'),
 ('청약 공고','APPLY_KEY',None)]
def reason(exc):
    """상태 번호와 서버가 준 우리말 안내만. 열쇠나 주소에 쓰이는 글자는 모두 버린다."""
    try:text=exc.read(3000).decode('utf-8','replace')
    except Exception:text=''
    number=re.search(r'"code"\s*:\s*(-?\d{1,4})\b',text)
    said=' '.join(re.findall('[가-힣]+',text))[:60]
    return ' '.join(x for x in (str(exc.code),number and '코드 '+number[1],said) if x)
def check(label,name,service):
    key=os.getenv(name,'').strip() or os.getenv('DATA_GO_KR_KEY','').strip()
    if not key:return '키 설정 확인 필요'
    month=(datetime.now(KST).date().replace(day=1)-timedelta(days=1)).strftime('%Y%m')
    if service:
        base='https://apis.data.go.kr/1613000/'+service
        params=dict(LAWD_CD='41133',DEAL_YMD=month,pageNo=1,numOfRows=1)
    else:
        base='https://api.odcloud.kr/api/ApplyhomeInfoDetailSvc/v1/getAPTLttotPblancDetail'
        params=dict(page=1,perPage=1)
    params['serviceKey']=urllib.parse.unquote(key)
    try:
        try:
            with urllib.request.urlopen(base+'?'+urllib.parse.urlencode(params),timeout=12) as res:data=res.read(1000000)
        except urllib.error.HTTPError as exc:
            if service or exc.code not in (401,403):raise
            # 청약홈은 열쇠를 머리말로도 받는다. 보내는 방법 때문인지 가려낸다.
            first=reason(exc);secret=params.pop('serviceKey')
            ask=urllib.request.Request(base+'?'+urllib.parse.urlencode(params),headers={'Authorization':'Infuser '+secret})
            try:
                with urllib.request.urlopen(ask,timeout=12) as res:data=res.read(1000000)
                print(label,'주소로 보내면',first,'· 머리말로 보내면 정상')
            except urllib.error.HTTPError as again:return '접근 거부 · 주소로 '+first+' · 머리말로 '+reason(again)
        if service:
            root,count,items=parse(data)
            if root.findtext('.//pageNo','1')!='1':return '응답 페이지 불일치'
            for kind,source in URL.items():
                if service==source:
                    validate_trades(f'auto/{kind}/41133-{month}.xml',items)
        else:
            doc=json.loads(data)
            count,items=int(doc['totalCount']),doc['data']
        if count<0 or not isinstance(items,list) or len(items)!=min(count,1):
            return '응답 건수 불일치'
        return '응답 정상' if count else '응답 정상 · 해당 조건 0건'
    except ProviderError as exc:return str(exc)
    except urllib.error.HTTPError as exc:
        if exc.code in (401,403):return '접근 거부 · '+reason(exc)
        if exc.code==429:return '호출 한도 확인'
        return 'HTTP '+str(exc.code)
    except (OSError,TimeoutError):return '통신 실패'
    except Exception:return '응답 형식 또는 API 상태 확인'

if __name__=='__main__':
    results=[(label,check(label,key,path)) for label,key,path in SERVICES]
    from address import query,locate
    key=os.getenv('KAKAO_REST_KEY','').strip()
    address='키 설정 확인 필요'
    if key:
        try:
            ll=locate(lambda u:query(u,key),'경기도','성남시 중원구','금광동','3950','41133')
            address='응답 정상' if ll else '단지 지번 일치 미확인'
        except RuntimeError as err:address=str(err)
        except Exception:address='응답 확인 필요'
    results.append(('카카오 지번 대조',address))
    for label,status in results:print(label,status)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print('### 공공 API 응답 확인',file=f)
            for label,status in results:print('- '+label+' · '+status,file=f)
    if any(not status.startswith('응답 정상') for _,status in results):
        raise SystemExit('일부 자료의 응답을 확인하지 못했습니다.')

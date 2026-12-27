"""행정안전부 공공서비스(혜택) 정보(data.go.kr 15113968)에서 개인과 가구가 신청하는 것만 모은다.
시도마다 한 파일로 나눠, 화면은 정부 전체와 사는 시도 두 파일만 받는다. 고르는 일은 기기 안에서 하므로 나이와 사는 곳이 밖으로 나가지 않는다.
하나라도 어긋나면 앞의 자료를 그대로 둔다."""
import json,os,re,shutil,sys,time,urllib.error,urllib.parse,urllib.request
from datetime import datetime,timedelta,timezone
from pathlib import Path

OUT=Path('app/facts/perks');KST=timezone(timedelta(hours=9))
API='https://api.odcloud.kr/api/gov24/v3/'
ROWS,MAX_CALLS=500,120

def ask(key,what,page,tries=4):
    q=dict(serviceKey=key,page=page,perPage=ROWS,returnType='JSON')
    for i in range(tries):
        try:
            with urllib.request.urlopen(API+what+'?'+urllib.parse.urlencode(q),timeout=40) as r:doc=json.loads(r.read());break
        # 오류 글에는 열쇠가 든 주소가 섞일 수 있어 번호와 종류만 남긴다.
        except urllib.error.HTTPError as e:
            if e.code in(401,403):raise PermissionError('활용신청이 필요하거나 아직 열리지 않음') from None
            why=str(e.code)
        except (OSError,ValueError) as e:why=type(e).__name__
        if i==tries-1:raise ConnectionError('혜택 자료 '+why)
        time.sleep(4*(i+1))
    try:return int(doc['totalCount']),list(doc['data'])
    except (KeyError,TypeError,ValueError):raise RuntimeError('혜택 자료 모양이 바뀜') from None

def pull(key,what,ask=ask):
    got,page,calls=[],1,0
    while True:
        calls+=1
        if calls>MAX_CALLS:raise RuntimeError('조회 횟수가 예상보다 많아 멈춤')
        total,rows=ask(key,what,page);got+=rows
        if len(got)>=total:return got
        if not rows:raise RuntimeError('혜택 자료가 중간에 끊김')
        page+=1

def main():
    key=urllib.parse.unquote(os.getenv('DATA_GO_KR_KEY','').strip())
    if not key:return print('열쇠가 없어 건너뜀')
    try:raw,cond=pull(key,'serviceList'),pull(key,'supportConditions')
    except (PermissionError,ConnectionError) as e:return print('::warning::이번에는 받지 못함, 앞의 자료를 그대로 둠:',e)
    Path('/tmp/raw.json').write_text(json.dumps(dict(list=raw,cond=cond),ensure_ascii=False))
    print('혜택',len(raw),'· 조건',len(cond))

if __name__=='__main__':main()

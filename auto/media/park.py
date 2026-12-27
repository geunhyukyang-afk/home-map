"""공영과 민영 주차장의 요금. 전국주차장정보표준데이터(data.go.kr 15012896)에서 기본요금과 추가요금이 모두 적힌 곳만 옮긴다.
0.1도 네모마다 파일 하나로 나눠, 앱은 코스가 지나는 네모만 받는다. 요금 칸이 비었거나 앞뒤가 안 맞는 줄은 버린다."""
import json,re,sys
from collections import Counter
from datetime import datetime
from pathlib import Path
sys.path[:0]=[str(Path(__file__).parents[1]/'facts')]

OUT=Path('app/facts/cost/park');PK='15012896'

def num(v):
    try:n=float(str(v if v is not None else '').replace(',','').strip())
    except ValueError:return None
    return int(n) if n>=0 and n==int(n) else None

def lot(r):
    """[이름, 위도, 경도, 기본 분, 기본 원, 추가 분, 추가 원, 하루 원 또는 0, 기준일] 또는 버린 까닭."""
    try:lat,lng=round(float(r['LATITUDE']),5),round(float(r['LONGITUDE']),5)
    except (KeyError,TypeError,ValueError):return '자리 없음'
    if not(32<lat<39.5 and 124<lng<132):return '자리 없음'
    name=re.sub(r'\s+',' ',str(r.get('PRKPLCE_NM') or '')).strip()[:40];day=str(r.get('REFERENCE_DATE') or '')[:10]
    if not name or not re.fullmatch(r'20\d\d-\d\d-\d\d',day):return '이름이나 기준일 없음'
    if re.search('거주자|전용',name):return '아무나 못 씀'
    info=str(r.get('PARKINGCHRGE_INFO') or '').strip()
    bt,bw,ut,uw,dw=(num(r.get(k)) for k in('BASIC_TIME','BASIC_CHARGE','ADD_UNIT_TIME','ADD_UNIT_CHARGE','DAY_CMMTKT'))
    if info=='무료':return [name,lat,lng,0,0,0,0,0,day] if not(bw or uw) else '무료인데 요금 있음'
    if info not in('유료','혼합'):return '요금 구분 없음'
    if not bt or bw is None or not ut or not uw:return '요금 빠짐'
    # 한 시간 요금이 2만 원을 넘거나 시간이 하루를 넘으면 잘못 적힌 줄로 본다.
    if bt>1440 or ut>1440 or uw*60/ut>20000 or bw*60/bt>20000:return '요금이 이상함'
    return [name,lat,lng,bt,bw,ut,uw,dw if dw and dw>=bw else 0,day]

def tiles(L):
    out={}
    for x in L:out.setdefault(f'{int(x[1]*10+1e-6)}_{int(x[2]*10+1e-6)}',[]).append(x)
    return {k:sorted(v) for k,v in out.items()}

def pick(rows,since):
    """기준일이 3년 넘게 지난 줄은 뺀다. 이름과 자리가 같은 줄은 새 것 하나만."""
    why,best=Counter(),{}
    for r in rows:
        x=lot(r)
        if isinstance(x,str):why[x]+=1;continue
        if x[8]<since:why['오래됨']+=1;continue
        k=(x[0],round(x[1],3),round(x[2],3))
        if k not in best or best[k][8]<x[8]:best[k]=x
    return list(best.values()),why

def main():
    import collect
    now=datetime.now();idx=OUT/'index.json'
    try:old=json.loads(idx.read_text())
    except (OSError,ValueError):old={}
    if old.get('got') and (now-datetime.fromisoformat(old['got'])).days<30:return print('주차장: 한 달이 안 지나 그대로 둠')
    free=collect.FREE in collect.get(f'{collect.PORTAL}/data/{PK}/standard.do').decode('utf-8','replace')
    rows=collect.standard(PK);print('주차장 줄',len(rows),'칸',sorted(rows[0]) if rows else '','제한 없음 문구',free)
    L,why=pick(rows,f'{now.year-3}-{now:%m-%d}');print('쓸 곳',len(L),'무료',sum(not x[4] and not x[6] for x in L),'버림',dict(why))
    if len(L)<max(1000,old.get('total',0)*.7):raise SystemExit('쓸 줄이 너무 적어 앞의 자료를 그대로 둠')
    T=tiles(L);OUT.mkdir(parents=True,exist_ok=True)
    for k,v in T.items():(OUT/f'{k}.json').write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
    for f in OUT.glob('*_*.json'):
        if f.stem not in T:f.unlink()
    idx.write_text(json.dumps(dict(got=now.strftime('%Y-%m-%d'),total=len(L),tiles=sorted(T),source='전국주차장정보표준데이터',url=f'https://www.data.go.kr/data/{PK}/standard.do',
        license=collect.FREE if free else '무료 공개. 자료 화면에 이용허락범위 문구가 없어 확인 못 함'),ensure_ascii=False,separators=(',',':')))

if __name__=='__main__':main()

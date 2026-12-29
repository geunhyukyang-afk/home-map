"""데이트로 걸을 만한 도시공원. 전국도시공원정보표준데이터(data.go.kr 15012890)에서 종류와 넓이로 골라 0.1도 네모마다 파일 하나로 나눈다.
어린이공원, 소공원, 묘지공원은 넣지 않는다. 시설이 하나도 안 적힌 곳은 지정만 되고 아직 만들지 않은 곳일 수 있어 뺀다.
경치나 분위기는 자료에 없으므로 적지 않는다. 앱은 코스를 짤 때 가까운 네모만 받는다."""
import json,re,sys
from collections import Counter
from datetime import datetime
from pathlib import Path
sys.path[:0]=[str(Path(__file__).parents[1]/'facts')]

OUT=Path('app/facts/park');PK='15012890'
# 종류마다 이만큼(제곱미터)은 넘어야 한 시간쯤 걸을 만하다고 본다. 우리가 정한 값이다. 자료가 정한 말이 아니다.
MIN={'근린공원':30000,'수변공원':10000,'역사공원':10000,'문화공원':10000,'도시자연공원':100000,'도시자연공원구역':100000}
MAX=40_000_000   # 이보다 넓게 적힌 것은 자릿수가 잘못된 줄로 본다
FAC=('MVM_FCLTY','AMSMT_FCLTY','CNVNNC_FCLTY','CLTR_FCLTY','ETC_FCLTY')

def clean(s):return re.sub(r'\s+',' ',str(s or '')).strip()

def name(s):
    """이름만으로 어디인지 알 수 있는 것만. '3호근린공원', '근린공원(12)' 같은 이름은 버린다."""
    n=re.sub(r'\s*[\[(<].*$','',clean(s)).strip()
    n=re.sub(r'(?<=[가-힣]) ?(근린|수변|역사|문화|체육|도시자연)공원$',r' \1공원',n) if re.search(r'[가-힣]{2,} ?(근린|수변|역사|문화|체육|도시자연)공원$',n) else n
    core=re.sub(r'(어린이|근린|수변|역사|문화|체육|도시자연)?\s*공원$','',n)
    if not 3<=len(n)<=24 or re.search(r'\d|미조성|예정|가칭|어린이|묘지|유아|놀이터|완충|녹지|현충|보훈|추모',n) or n!='중앙공원' and not re.search('[가-힣]{2}',core or ''):return ''
    return n

def park(r):
    """[이름, 위도, 경도, 종류, 넓이(제곱미터), 기준일] 또는 버린 까닭."""
    kind=clean(r.get('PARK_SE'))
    if kind not in MIN:return '종류 '+(kind or '없음')
    try:lat,lng=round(float(r['LATITUDE']),5),round(float(r['LONGITUDE']),5)
    except (KeyError,TypeError,ValueError):return '자리 없음'
    if not(32<lat<39.5 and 124<lng<132):return '자리 없음'
    try:area=round(float(str(r.get('PARK_AR') or '').replace(',','')))
    except ValueError:return '넓이 없음'
    if area<MIN[kind]:return '작음'
    if area>MAX:return '넓이가 이상함'
    if not any(clean(r.get(k)).strip('-0없음 ') for k in FAC):return '시설 안 적힘'
    n=name(r.get('PARK_NM'))
    if not n:return '이름으로 알 수 없음'
    day=clean(r.get('REFERENCE_DATE'))[:10]
    if not re.fullmatch(r'20\d\d-\d\d-\d\d',day):return '기준일 없음'
    return [n,lat,lng,kind,area,day]

def pick(rows,since):
    """이름이 같고 300m 안이면 한 곳으로 치고 새 줄을 남긴다."""
    why,best=Counter(),{}
    for r in rows:
        x=park(r)
        if isinstance(x,str):why[x]+=1;continue
        if x[5]<since:why['오래됨']+=1;continue
        k=(x[0].replace(' ',''),round(x[1]/.003),round(x[2]/.003))
        if k not in best or best[k][5]<x[5]:best[k]=x
    return list(best.values()),why

def tiles(L):
    out={}
    for x in L:out.setdefault(f'{int(x[1]*10+1e-6)}_{int(x[2]*10+1e-6)}',[]).append(x[:5])
    return {k:sorted(v) for k,v in out.items()}

def main():
    import collect
    now=datetime.now();idx=OUT/'index.json'
    try:old=json.loads(idx.read_text())
    except (OSError,ValueError):old={}
    if old.get('got') and (now-datetime.fromisoformat(old['got'])).days<30:return print('공원: 한 달이 안 지나 그대로 둠')
    rows=collect.standard(PK);print('공원 줄',len(rows),'칸',sorted(rows[0]) if rows else '');print(json.dumps(rows[:2],ensure_ascii=False)[:1500])
    L,why=pick(rows,f'{now.year-3}-{now:%m-%d}');print('쓸 곳',len(L),dict(Counter(x[3] for x in L)),'버림',why.most_common(30))
    print('예',[x[0] for x in L[::max(1,len(L)//60)]])
    if len(L)<max(500,old.get('total',0)*.7):raise SystemExit('쓸 줄이 너무 적어 앞의 자료를 그대로 둠')
    T=tiles(L);OUT.mkdir(parents=True,exist_ok=True)
    for k,v in T.items():(OUT/f'{k}.json').write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
    for f in OUT.glob('*_*.json'):
        if f.stem not in T:f.unlink()
    days=sorted(x[5] for x in L)
    idx.write_text(json.dumps(dict(got=now.date().isoformat(),asOf=days[-1],oldest=days[0],total=len(L),cells=sorted(T),source='전국도시공원정보표준데이터',license='공공데이터포털 전국 표준데이터, 출처를 적고 씀',url=f'{collect.PORTAL}/data/{PK}/standard.do'),ensure_ascii=False)+'\n')

if __name__=='__main__':main()

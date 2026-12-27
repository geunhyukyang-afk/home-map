"""최근 새로 계약된 전세와 월세를 시도마다 몇 곳씩 골라 둔다. 저장소 뿌리에서 실행한다.
아파트는 app/rent/hot.json, 빌라는 hotv.json, 오피스텔은 hoto.json.

app/rent 에 이미 올라간 시군구 파일만 읽는다. 따로 받는 자료는 없다.
한 단지는 가장 최근 새 계약 하나로 한 번만 나온다. 갱신 계약, 임대 전용 단지, 같은 단지의 다른 계약보다 절반도 안 되는 값은 뺀다.
시군구 파일에는 면적마다 최근 다섯 줄만 있어 건수를 세지 않는다. 그래서 '많이'가 아니라 '최근'만 말한다.
"""
import json
from datetime import date,timedelta
from pathlib import Path
from statistics import median
# 아파트만 전용 30㎡보다 작은 집(원룸형)을 뺀다. 빌라와 오피스텔은 그런 집이 보통이다.
TINY,TOP,DAYS=30,12,60
HEADS=('','v','o')

def worth(r,wol):
    """보증금과 월세를 함께 견주려고 월세 1만을 보증금 200만으로 셈한다. 화면(rent-guide.js)의 셈과 같다."""
    return r[2]+200*r[3] if wol else r[2]

def last_new(sizes,wol,since,tiny=TINY):
    """단지에서 가장 최근의 보통 새 계약: (면적, 줄). 없으면 None."""
    w=4 if wol else 3;best=None
    for area,rows in sizes:
        new=[r for r in rows if len(r)<=w or not r[w]]
        if area<tiny or not new:continue
        mid=median(worth(r,wol) for r in new)
        for r in new:
            if r[0]<since or worth(r,wol)<mid/2:continue
            if best is None or (r[0],-area)>(best[1][0],-best[0]):best=(area,r[:w])
    return best

def build(codes,base,today,top=TOP,head=''):
    """codes: {시군구 번호: 시도 이름}. 시도 이름은 지도와 순위가 쓰는 app/nat/index.json 을 따른다."""
    since=(today-timedelta(days=DAYS)).strftime('%y.%m.%d');out={};upd=''
    for code,sido in codes.items():
        try:whole,monthly=[json.loads((base/f'{p}{code}.json').read_text()) for p in (head,'m'+head)]
        except FileNotFoundError:continue
        names=monthly.get('n',{});skip={x for k in ('q','qp','qr') for x in monthly.get(k) or []}
        upd=max(upd,monthly['upd'])
        for kind,data in (('jeon',whole),('wol',monthly)):
            for ref,sizes in data['d'].items():
                if ref in skip or ref not in names or '임대' in names[ref][1] or '행복주택' in names[ref][1]:continue
                got=last_new(sizes,kind=='wol',since,0 if head else TINY)
                if got:out.setdefault(sido,{}).setdefault(kind,[]).append([code,ref,names[ref],got[0],got[1]])
    # 계약일만 본다. 같은 날끼리는 단지 번호로 가른다. 까닭 없는 순위를 만들지 않는다.
    order=lambda r:(r[4][0],r[1])
    for kinds in out.values():
        for k in kinds:kinds[k]=sorted(kinds[k],key=order,reverse=True)[:top]
    # 전국은 시도마다 가장 최근 것부터 하나씩 번갈아 놓는다. 한 시도가 목록을 다 차지하지 않는다.
    nation={}
    for k in ('jeon','wol'):
        L=[(i,r) for s in sorted(out) for i,r in enumerate(out[s].get(k,[]))]
        nation[k]=[r for _,r in sorted(L,key=lambda x:(-x[0],order(x[1])),reverse=True)[:top]]
    return {'upd':upd,'days':DAYS,'d':{'전국':nation,**dict(sorted(out.items()))}} if out else None

def publish(today,base=Path('app/rent'),index=Path('app/nat/index.json')):
    codes={c:sd for sd,v in json.loads(index.read_text())['d'].items() for c in v['sg']}
    out={}
    for head in HEADS:
        data=build(codes,base,today,head=head)
        if data:(base/f'hot{head}.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')));out[head]=data
    return out

if __name__=='__main__':
    from datetime import datetime,timezone
    d=publish(datetime.now(timezone(timedelta(hours=9))).date())
    print({h or 'apt':{s:[len(v) for v in x.values()] for s,x in v['d'].items()} for h,v in d.items()})

"""오늘 새로 들어온 실거래. 지난번 게시 때 없던 신고만 고른다.

처음 돌 때는 견줄 지난번이 없으므로 기준만 적고 아무것도 새것이라 하지 않는다.
"""
import collections,json
from datetime import date,timedelta
from pathlib import Path

DAYS=60
def key(i,area,when,floor,price):return f'{i}|{area:g}|{when}|{floor}|{price}'

def update(places,today,state):
    """places: {id: (sido, name, region, sg, villa, rows)}, rows: [area, price, floor, 'yy.mm.dd', direct]"""
    since=(today-timedelta(days=DAYS)).strftime('%y.%m.%d');day=today.strftime('%y.%m.%d')
    cur={key(i,r[0],r[3],r[2],r[1]):(i,r) for i,p in places.items() for r in p[5] if r[3]>=since}
    seen=state.get('seen') or {}
    new=[k for k in cur if k not in seen]
    # 처음이거나 수집 범위가 한꺼번에 넓어진 때는 새 신고와 구별할 수 없다.
    if not seen or len(new)>max(3000,len(seen)*.2):return {'seen':{k:v[1][3] for k,v in cur.items()},'day':'','keys':[]}
    # 새 신고가 아직 없는 날에는 마지막으로 들어온 날의 목록을 그 날짜와 함께 그대로 둔다.
    keys=state.get('keys',[]) if not new or state.get('day')==day else []
    return {'seen':{**{k:v for k,v in seen.items() if v>=since},**{k:cur[k][1][3] for k in new}},
            'day':day if new else state.get('day',''),'keys':[k for k in dict.fromkeys(keys+new) if k in cur]}

def listed(places,state):
    """새 신고 전부를 시도와 종류마다 최근 계약부터 놓는다."""
    lists=collections.defaultdict(list)
    for k in state['keys']:
        i,area,when,floor,price=k.split('|');sd,n,rg,sg,villa,rows=places[i]
        direct=any(r[4] for r in rows if key(i,r[0],r[3],r[2],r[1])==k)
        lists[sd,'villa' if villa else 'apt'].append([i,n,rg,sg,float(area),int(price),when,int(floor),int(direct)])
    for rows in lists.values():rows.sort(key=lambda r:(r[6],r[5],r[0]),reverse=True)
    return lists

def board(places,state,top=20):
    """한 지역이 앞을 차지하지 않게 전국 목록은 시도를 번갈아 놓는다. 그 안에서는 최근 계약부터."""
    out={};whole=collections.defaultdict(list)
    for (sd,kind),rows in listed(places,state).items():
        out.setdefault(sd,{})[kind]=[len(rows),rows[:top]]
        whole[kind]+=[(n,-int(r[6].replace('.','')),sd,r) for n,r in enumerate(rows)]
    for kind,rows in whole.items():
        out.setdefault('전국',{})[kind]=[len(rows),[r[3] for r in sorted(rows,key=lambda r:r[:3])[:top]]]
    return {'day':state['day'],'d':out}

def save(places,today,memory='auto/x/seen.json',path='app/nat/fresh.json'):
    try:state=json.loads(Path(memory).read_text())
    except (OSError,ValueError):state={}
    state=update(places,today,state)
    Path(memory).write_text(json.dumps(state,ensure_ascii=False,separators=(',',':')))
    Path(path).write_text(json.dumps(board(places,state),ensure_ascii=False,separators=(',',':')))
    print('새로 들어온 실거래',state['day'],len(state['keys']),flush=True)
    return state

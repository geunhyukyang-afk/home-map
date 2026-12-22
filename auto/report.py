"""Neighbourhood report: each complex's latest sale next to its sale about a year earlier. Same exclusive area only."""
import collections,json
from rank import day
RECENT=60
YEAR=(300,430)
def pair(rows,today):
    """rows: [area, price, floor, 'yy.mm.dd', direct]. Returns [area, latest, earlier] or None."""
    areas=collections.defaultdict(lambda:collections.defaultdict(list))
    for area,price,floor,when,direct in rows:
        # Low floors and direct deals often sit apart from the usual price, so they are not compared.
        if not direct and floor>2:areas[area][when].append([when,floor,price])
    best=None
    for area,days in areas.items():
        # Several prices on one day have no single answer.
        single={d:s[0] for d,s in days.items() if len({x[2] for x in s})==1}
        last=max(days)
        if last not in single or not 0<=(today-day(last)).days<=RECENT:continue
        gap=lambda d:(day(last)-day(d)).days
        old=[d for d in single if YEAR[0]<=gap(d)<=YEAR[1]]
        if not old:continue
        prev=min(old,key=lambda d:(abs(gap(d)-365),d))
        row=[area,single[last],single[prev]]
        if best is None or (last,-area)>(best[1][0],-best[0]):best=row
    return best
def build(places,today,top=12):
    """places: {id: (sido, name, region, sg, villa, rows)}"""
    out={}
    for i,(sd,n,rg,sg,villa,rows) in places.items():
        b=out.setdefault(sg,{}).setdefault('villa' if villa else 'apt',dict(n=0,up=0,dn=0,eq=0,rows=[]))
        b['n']+=sum(0<=(today-day(r[3])).days<=30 for r in rows)
        hit=pair(rows,today)
        if not hit:continue
        area,last,prev=hit;gap=last[2]-prev[2]
        b['up' if gap>0 else 'dn' if gap<0 else 'eq']+=1
        b['rows'].append([i,n,rg,sg,area,gap,last,prev])
    for kinds in out.values():
        for b in kinds.values():
            b['rows'].sort(key=lambda r:r[0]);b['rows'].sort(key=lambda r:r[6][0],reverse=True)
            del b['rows'][top:]
    return out
def save(places,today,path='app/nat/report.json'):
    json.dump({'upd':today.strftime('%y.%m.%d'),'d':build(places,today)},open(path,'w'),ensure_ascii=False,separators=(',',':'))

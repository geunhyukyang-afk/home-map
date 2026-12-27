"""Rank reported sales by region. Only like for like: same complex, same exclusive area, both dated."""
import collections,heapq,json
from datetime import date,timedelta
TINY=30 # Same line the app draws: a complex whose largest unit is under 30 square metres is studio-type.
def day(s):
    y,m,d=map(int,s.split('.'));return date(2000+y,m,d)
def moves(rows,today,days=30):
    """rows: [area, price, floor, 'yy.mm.dd', direct]. Yields the latest sale and the one before it."""
    areas=collections.defaultdict(list)
    for area,price,floor,when,direct in rows:
        # Low floors and direct deals often sit apart from the usual price, so they are not compared.
        if not direct and floor>2:areas[area].append((when,floor,price))
    for area,sales in areas.items():
        days_=collections.defaultdict(list)
        for s in sales:days_[s[0]].append(s)
        order=sorted(days_)
        if len(order)<2 or not 0<=(today-day(order[-1])).days<=days or (today-day(order[-2])).days>365:continue
        last,prev=days_[order[-1]],days_[order[-2]]
        # Several prices on one day have no single answer.
        if len({s[2] for s in last})>1 or len({s[2] for s in prev})>1:continue
        yield area,last[0],prev[0]
def below(rows,today,days=30):
    """Yields the latest sale and the highest earlier one held for the same area."""
    areas=collections.defaultdict(list)
    for area,price,floor,when,direct in rows:
        if not direct and floor>2:areas[area].append((when,floor,price))
    for area,sales in areas.items():
        latest=max(s[0] for s in sales);last={s for s in sales if s[0]==latest};before=[s for s in sales if s[0]<latest]
        if not before or not 0<=(today-day(latest)).days<=days or len({s[2] for s in last})>1:continue
        high=max(before,key=lambda s:(s[2],s[0]));now=min(last)
        if now[2]<high[2]:yield area,now,high
BEST=(lambda r:(-r[5],-r[7],r[0])),(lambda r:(-abs(r[5]),r[0]))
def within(rows,price,order,top=10):
    """Enough rows to name the first `top` complexes under any price ceiling: a row is dropped only when
    `top` complexes that rank above it cost no more, because no ceiling can then bring it into the list."""
    kept=[]
    for r in sorted(rows,key=order):
        if len({k[0] for k in kept if price(k)<=price(r)})<top:kept.append(r)
    return kept
def bulk(dates):
    """One filing of many homes at once (a builder's lot, a company's purchase): over half of five or more sales on one day."""
    return len(dates)>=5 and max(collections.Counter(dates).values())*2>len(dates)
def affordable(places,today,top=10):
    """Per region only; the app merges regions itself. Every area counts, not just the widest move of a complex."""
    lists=collections.defaultdict(list)
    for i,(sd,n,rg,sg,villa,rows) in places.items():
        kind='villa' if villa else 'apt'
        for area,last,prev in moves(rows,today):
            gap=last[2]-prev[2]
            if gap:lists[sd,kind,'up' if gap>0 else 'dn'].append([i,n,rg,sg,area,gap,list(last),list(prev)])
        for area,last,high in below(rows,today):lists[sd,kind,'pk'].append([i,n,rg,sg,area,last[2]-high[2],list(last),list(high)])
        recent=[r[3] for r in rows if 0<=(today-day(r[3])).days<30]
        if not recent or bulk(recent) or not villa and max(r[0] for r in rows)<TINY:continue
        # A busy complex is affordable through its cheapest area, by that area's own latest ordinary sale.
        latest={}
        for area,price,floor,when,direct in rows:
            if not direct and floor>2 and 0<=(today-day(when)).days<30:latest[area]=max(latest.get(area,('',0,0)),(when,price,floor))
        if latest:
            area,(when,price,floor)=min(latest.items(),key=lambda x:(x[1][1],x[0]))
            lists[sd,kind,'vol'].append([i,n,rg,sg,area,len(recent),max(recent),len(set(recent)),[when,floor,price]])
    out={}
    for (sd,kind,key),rows in lists.items():
        out.setdefault(sd,{}).setdefault(kind,{})[key]=within(rows,(lambda r:r[8][2]) if key=='vol' else (lambda r:r[6][2]),BEST[key!='vol'],top)
    return out
def build(places,today,counted,top=10):
    """places: {id: (sido, name, region, sg, villa, rows)}"""
    lists=collections.defaultdict(list)
    for i,(sd,n,rg,sg,villa,rows) in places.items():
        kind='villa' if villa else 'apt';best={}
        for area,last,prev in moves(rows,today):
            gap=last[2]-prev[2];key='up' if gap>0 else 'dn'
            if gap and (key not in best or abs(gap)>abs(best[key][5])):best[key]=[i,n,rg,sg,area,gap,list(last),list(prev)]
        # Only the full collection holds enough months to name a highest sale.
        if counted:
            for area,last,high in below(rows,today):
                gap=last[2]-high[2]
                if 'pk' not in best or gap<best['pk'][5]:best['pk']=[i,n,rg,sg,area,gap,list(last),list(high)]
        # Ranked by the number of sales. A complex sold in bulk on one day is left out, or it would lead the list.
        recent=[r[3] for r in rows if 0<=(today-day(r[3])).days<30] if counted else []
        tiny=not villa and max((r[0] for r in rows),default=0)<TINY
        if recent and not tiny and not bulk(recent):
            best['vol']=[i,n,rg,sg,0,len(recent),max(recent),len(set(recent))]
            # The newest ordinary sale, so the first screen can show a real price beside the count.
            usual=[(when,area,floor,price) for area,price,floor,when,direct in rows if not direct and floor>2 and 0<=(today-day(when)).days<30]
            if usual:
                when,area,floor,price=max(usual);best['vol'].append([when,floor,price,area])
        for key,row in best.items():
            for where in ('전국',sd):lists[where,kind,key].append(row)
    out={}
    for (where,kind,key),rows in lists.items():
        out.setdefault(where,{}).setdefault(kind,{})[key]=heapq.nsmallest(top,rows,key=BEST[key!='vol'])
    return out
def save(places,today,counted,path='app/nat/rank.json'):
    json.dump({'upd':today.strftime('%y.%m.%d'),'days':30,'direct':counted,'fit':counted,'d':build(places,today,counted)},open(path,'w'),ensure_ascii=False,separators=(',',':'))
def save_fit(places,today,state,path='app/nat/rankfit.json'):
    from fresh import listed
    d=affordable(places,today)
    for (sd,kind),rows in listed(places,state).items():d.setdefault(sd,{}).setdefault(kind,{})['new']=rows
    json.dump({'upd':today.strftime('%y.%m.%d'),'day':state['day'],'d':d},open(path,'w'),ensure_ascii=False,separators=(',',':'))
if __name__=='__main__':
    # Published files keep only the newest sales of each area, enough for price moves but not for counts.
    index=json.load(open('app/nat/index.json'));places={}
    for sd,v in index['d'].items():
        for path,villa in ((f"app/nat/{v['f']}.json",0),(f"app/nat/v{v['f']}.json",1)):
            try:L=json.load(open(path))
            except OSError:continue
            for a in L:
                sizes=[(a['ar'],a['tr'])]+[(z[0],z[4]) for z in a.get('sz',[])]
                places[a['id']]=(sd,a['n'],a['rg'],a['sg'],villa or a.get('ty')=='빌라',[[ar,t[2],t[1],t[0],len(t)>3] for ar,tr in sizes for t in tr])
    save(places,max(day(r[3]) for p in places.values() for r in p[5]),False)

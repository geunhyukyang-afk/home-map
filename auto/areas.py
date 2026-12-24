"""Group by the reported exclusive area. Do not truncate ties at a date boundary."""
from collections import defaultdict
from datetime import date,timedelta
def day(s):
    y,m,d=map(int,s.split('.'));return date(2000+y,m,d)
def text(d):return d.strftime('%y.%m.%d')
def year_back(d):
    try:return d.replace(year=d.year-1)
    except ValueError:return d.replace(year=d.year-1,day=28)
def year(group,kept,today):
    """[count, low, high, 'yy.mm', monthly counts newest first] of the last year, only when some of it is not kept."""
    start=text(year_back(today))
    rows=[r for r in group if r[4]>=start]
    if len(rows)<=sum(r[4]>=start for r in kept):return
    months=[0]*7
    for r in rows:
        back=(today.year-2000-int(r[4][:2]))*12+today.month-int(r[4][3:5])
        if 0<=back<7:months[back]+=1
    return [len(rows),min(r[1] for r in rows),max(r[1] for r in rows),today.strftime('%y.%m'),months]
def trade(r):
    """[date, floor, price], plus 1 when the source marks it as a direct deal between the two parties.
    A sale whose ownership registration date is reported ends with one more 1: [date, floor, price, 0 or 1, 1]."""
    direct,registered=len(r)>5 and r[5],len(r)>6 and r[6]
    return [r[4],r[3],r[1]]+([int(direct),1] if registered else [1] if direct else [])
def by_area(rows,today):
    # The app compares prices over three months, so every sale of that span is kept. The margin covers late builds.
    span=text(today-timedelta(days=107))
    buckets=defaultdict(list)
    for record in rows:
        if 0<record[0]:buckets[record[0]].append(record)
    if not buckets:return
    def order(r):return (r[4],r[3],r[1])
    for group in buckets.values():group.sort(key=order)
    keys=sorted(buckets,key=lambda a:(len(buckets[a]),buckets[a][-1][4],-a),reverse=True)
    def recent(key,limit):
        group=buckets[key];first=min(group[-min(limit,len(group))][4],span)
        return [r for r in group if r[4]>=first]
    rest=[]
    for ar in sorted(keys[1:]):
        u=recent(ar,6)
        y=year(buckets[ar],u,today)
        rest.append([ar,u[-1][1],u[-1][4],u[-1][3],[trade(x) for x in u]]+([y] if y else []))
    main=recent(keys[0],12)
    return keys[0],main,rest,year(buckets[keys[0]],main,today)

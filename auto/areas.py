"""Group by the reported exclusive area. Do not truncate ties at a date boundary."""
from collections import defaultdict
def trade(r):
    """[date, floor, price], plus 1 when the source marks it as a direct deal between the two parties."""
    return [r[4],r[3],r[1]]+([1] if len(r)>5 and r[5] else [])
def by_area(rows):
    buckets=defaultdict(list)
    for record in rows:
        if 0<record[0]:buckets[record[0]].append(record)
    if not buckets:return
    def order(r):return (r[4],r[3],r[1])
    for group in buckets.values():group.sort(key=order)
    keys=sorted(buckets,key=lambda a:(len(buckets[a]),buckets[a][-1][4],-a),reverse=True)
    def recent(key,limit):
        group=buckets[key];first=group[-min(limit,len(group))][4]
        return [r for r in group if r[4]>=first]
    rest=[]
    for ar in sorted(keys[1:]):
        u=recent(ar,6)
        rest.append([ar,u[-1][1],u[-1][4],u[-1][3],[trade(x) for x in u]])
    return keys[0],recent(keys[0],12),rest

"""Group by the reported exclusive area. Do not truncate ties at a date boundary."""
from collections import defaultdict
def by_area(rows,villa):
    buckets=defaultdict(list)
    for record in rows:
        if 0<record[0] and (not villa or 33<=record[0]<=132):buckets[record[0]].append(record)
    if sum(map(len,buckets.values()))<2:return
    def order(r):return (r[4],r[3],r[1])
    for group in buckets.values():group.sort(key=order)
    keys=sorted(buckets,key=lambda a:(len(buckets[a]),buckets[a][-1][4],-a),reverse=True)
    def recent(key,limit):
        group=buckets[key];first=group[-min(limit,len(group))][4]
        return [r for r in group if r[4]>=first]
    rest=[]
    for ar in sorted(keys[1:]):
        u=recent(ar,6)
        rest.append([ar,u[-1][1],u[-1][4],u[-1][3],[[x[4],x[3],x[1]] for x in u]])
    return keys[0],recent(keys[0],12),rest

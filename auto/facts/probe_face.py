import re,osmium,json,gzip,sys
from collections import Counter
KEEP=('building','name','name:ko','addr:housenumber','addr:street','building:levels','height','landuse','residential','ref','addr:housename','building:name','building:unit','barrier')
out=[];C=Counter();fp=osmium.FileProcessor(sys.argv[1]).with_areas(osmium.filter.KeyFilter('building','landuse')).with_filter(osmium.filter.KeyFilter('building','landuse'))
for o in fp:
    if not o.is_area():continue
    t=dict(o.tags);b=t.get('building');C[b or 'landuse='+t.get('landuse','')]+=1
    if not b and t.get('landuse')!='residential':continue
    for r in o.outer_rings():
        P=[(round(n.lat,6),round(n.lon,6)) for n in r]
        if b=='apartments' or t.get('landuse')=='residential' and t.get('name') or b and re.search(r'\d동$',t.get('name','')):out.append([{k:v for k,v in t.items() if k in KEEP},P])
print(C.most_common(25),len(out))
with gzip.open('face-probe.json.gz','wt') as f:json.dump(out,f,ensure_ascii=False,separators=(',',':'))

"""Official annual prices per household, reduced to what was actually published: lowest and highest per area. No averages."""
import collections,csv,io,zipfile

FIELDS=('기준연도','기준월','법정동코드','시도','시군구','읍면','동리','특수지코드','본번','부번','단지명','전용면적','공시가격')

def lot(kind,main,sub):
    if kind not in ('0','1') or not main.isdigit() or not int(main):return ''
    return ('산' if kind=='1' else '')+str(int(main))+('-'+str(int(sub)) if sub.isdigit() and int(sub) else '')

def reduce(rows,places):
    """(code, lot, name) -> {area: [homes, lowest, highest]} in units of 10,000 won."""
    out=collections.defaultdict(dict);towns={};stats=collections.Counter();base=set()
    for r in rows:
        stats['rows']+=1;base.add(r['기준연도']+r['기준월'])
        won=int(r['공시가격'] or 0);area=float(r['전용면적'] or 0)
        if won<=0 or area<=0:stats['no price']+=1;continue
        key=r['법정동코드']
        if key not in towns:
            low=r['동리'].strip();high=r['읍면'].strip()
            towns[key]=places.current(key,r['시도'],r['시군구'].strip(),high or low,low if high else '')
        code=towns[key]
        if not code:stats['no place']+=1;continue
        price=won//10000 if won%10000==0 else won/10000
        group=out[(code,lot(r['특수지코드'],r['본번'],r['부번']),r['단지명'].strip())];g=group.get(area)
        if g is None:group[area]=[1,price,price]
        else:
            g[0]+=1
            if price<g[1]:g[1]=price
            if price>g[2]:g[2]=price
    if len(base)!=1:raise ValueError('mixed base dates '+str(sorted(base)[:4]))
    if stats['no place']>stats['rows']*.01:raise ValueError('too many unplaced prices '+str(dict(stats)))
    return out,base.pop(),dict(stats)

def attach(groups,homes):
    """Give each complex its own prices by lot and printed name. Two complexes with one key get none,
    and neither does one whose priced homes differ from its household count by more than 5% (or two homes)."""
    owner=collections.defaultdict(list)
    for towns in homes.values():
        for code,(_,rows) in towns.items():
            for r in rows:
                if r[0]:owner[(code,r[0],r[1])].append((r[7],r[4]))
    out=collections.defaultdict(dict);missed=households=0
    for key,areas in groups.items():
        ids=owner.get(key,());n=sum(a[0] for a in areas.values())
        if len(ids)!=1 or abs(n-ids[0][1])>max(2,ids[0][1]*.05):missed+=n;continue
        households+=n
        out[key[0][:5]][ids[0][0]]=[[a,*v] for a,v in sorted(areas.items())]
    return dict(out),households,missed

def read(path):
    with zipfile.ZipFile(path) as z:
        # The archive also carries a layout note, so take the data file by size.
        files=[i for i in z.infolist() if not i.is_dir()]
        big=max(files,key=lambda i:i.file_size)
        print('공시가격 묶음',[(i.file_size,i.filename[-24:]) for i in files],flush=True)
        with z.open(big) as f:
            rows=csv.DictReader(io.TextIOWrapper(f,'utf-8-sig',newline=''))
            if not set(FIELDS)<=set(rows.fieldnames or ()):raise ValueError('price columns')
            yield from rows

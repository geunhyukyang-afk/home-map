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

RULE=3  # raise when attach changes, so the same edition is sorted again

def attach(groups,homes):
    """Give each complex its own prices by lot and printed name, when the priced homes are its household count
    within 5% (or two homes). Two complexes with one key get none. A complex whose lot could not be read is known
    by its name alone, so it must be the only complex of that name in its town.

    What is left is tried two more ways, each only for a complex whose own lot and name carry prices:
    - A large complex is priced building by building under several lots. It takes every unused group of its name
      in its town when no other complex there has that name and together they are exactly its household count.
    - Rented homes are not priced, so a complex with some has fewer priced homes than households. It takes the
      prices of its own lot when they cover at least half of it. The app says how many homes were priced."""
    owner=collections.defaultdict(list);named=collections.Counter()
    for towns in homes.values():
        for code,(_,rows) in towns.items():
            for r in rows:
                named[code,r[1]]+=1
                if r[0] or r[1]:owner[code,r[0],r[1]].append((r[7],r[4]))
    out=collections.defaultdict(dict);spare=collections.defaultdict(dict);count=lambda areas:sum(a[0] for a in areas.values())
    def give(code,no,areas):out[code[:5]][no]=[[a,*v] for a,v in sorted(areas.items())]
    for (code,l,name),areas in groups.items():
        ids=owner.get((code,l,name),())
        if len(ids)==1 and close(count(areas),ids[0][1]) and (l or named[code,name]==1):give(code,ids[0][0],areas)
        elif l and name:spare[code,name][l]=areas
    for (code,name),lots in spare.items():
        mine=[(l,*owner[code,l,name][0]) for l in lots if len(owner.get((code,l,name),()))==1]
        if named[code,name]==1 and len(mine)==1 and len(lots)>1 and sum(map(count,lots.values()))==mine[0][2]:
            whole={}
            for areas in lots.values():
                for a,(c,low,high) in areas.items():
                    w=whole.setdefault(a,[0,low,high]);w[0]+=c;w[1]=min(w[1],low);w[2]=max(w[2],high)
            give(code,mine[0][1],whole);continue
        for l,no,units in mine:
            if units<=2*count(lots[l])<2*units:give(code,no,lots[l])
    households=sum(a[1] for t in out.values() for areas in t.values() for a in areas)
    return dict(out),households,sum(map(count,groups.values()))-households

def close(n,units):return abs(n-units)<=max(2,units*.05)

def explain(groups,homes,out,most=12):
    """Why complexes were left without prices, for the run log: counts by reason and the largest of each."""
    priced={no for t in out.values() for no in t};town=collections.defaultdict(dict);named=collections.Counter();twins=collections.Counter()
    for (code,l,name),areas in groups.items():town[code,name][l]=sum(a[0] for a in areas.values())
    for towns in homes.values():
        for code,(_,rows) in towns.items():
            for r in rows:named[code,r[1]]+=1;twins[code,r[0],r[1]]+=1
    why=collections.defaultdict(list)
    for towns in homes.values():
        for code,(where,rows) in towns.items():
            for r in rows:
                if r[7] in priced:continue
                lots=town.get((code,r[1]),{});own=lots.get(r[0]);n=sum(lots.values())
                reason=('지번 없음' if not r[0] else '같은 지번과 이름인 단지가 둘' if twins[code,r[0],r[1]]>1 else
                    '같은 이름의 가격 없음' if not lots else
                    ('제 지번 가격 없음' if own is None else '제 지번 호수가 적음' if own<r[4] else '제 지번 호수가 많음')+
                    (', 같은 이름 단지가 또 있음' if named[code,r[1]]>1 else ', 동네 합은 맞음' if close(n,r[4]) else ', 동네 합이 적음' if n<r[4] else ', 동네 합이 많음'))
                why[('아파트' if r[2]==1 else '연립·다세대')+' · '+reason].append((r[4],where,r[0],r[1],own,n,len(lots)))
    for k in sorted(why,key=lambda k:-len(why[k])):
        yield f'{k}: {len(why[k]):,}곳 {sum(v[0] for v in why[k]):,}세대'
        for units,where,l,name,own,n,lots in sorted(why[k],key=lambda v:-v[0])[:most]:
            yield f'    {where} {l} {name} {units:,}세대, 제 지번 {own or 0:,}호, 같은 이름 {lots}필지 {n:,}호'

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

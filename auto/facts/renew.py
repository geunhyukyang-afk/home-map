"""Official stages of reconstruction and redevelopment zones, joined to complexes only when the name leaves no doubt.

The sources have no coordinates and no complex code. A zone that matches nothing is still a zone:
the absence of a match never means that a home is outside of one."""
import csv,io,re

RULE=2  # raise when the matching changes, so the same edition is joined again

STAGE={'정비구역지정':'정비구역 지정','구역지정':'정비구역 지정','추진위구성':'추진위원회 승인','추진위원회승인':'추진위원회 승인','조합설립인가':'조합설립 인가','사업시행자지정':'사업시행자 지정',
    '사업시행인가':'사업시행 인가','사업시행계획인가':'사업시행 인가','관리처분인가':'관리처분 인가','관리처분계획인가':'관리처분 인가','이주및철거':'이주와 철거','착공':'착공','착공및일반분양':'착공','해산및청산':'해산과 청산'}
KIND={'재개발(주택정비)':'재개발','재개발(도시정비)':'재개발','재건축(공동주택)':'재건축','재건축(단독주택)':'재건축','주거환경개선':'주거환경개선'}

def bare(text):return re.sub(r'^\d+\)','',re.sub(r'\s','',str(text or '')))
def national(data):
    """The ministry's yearly file: [(sido, sigungu, zone, stage, kind, homes)]."""
    out=[]
    for r in csv.DictReader(io.StringIO(data.decode('cp949'))):
        stage,kind=STAGE.get(bare(r['현 사업추진단계'])),KIND.get(bare(r['사업유형']))
        if not stage or not kind:raise ValueError('new stage or kind '+r['현 사업추진단계']+r['사업유형'])
        n=re.sub(r'\D','',r['공급 예정 세대수'] or '');out.append((r['시도'].strip(),r['시군구'].strip(),' '.join(r['구역명칭'].split()),stage,kind,int(n or 0)))
    return out
def local(rows):
    """The standard table some cities keep up to date themselves: the same, then designated and checked days."""
    out=[]
    for r in rows:
        stage=STAGE.get(bare(r['PRGRS_STP_CN']))
        if stage:out.append((r['CTPV_NM'],r['SGG_NM'],' '.join(r['ZONE_NM'].split()),stage,'',int(re.sub(r'\D','',r.get('HH_CNT') or '') or 0),r.get('DSGN_YMD') or '',r.get('DATA_CRTR_YMD') or ''))
    return out

def key(name):
    """'월계동 신 아파트 재건축정비사업구역' and '월계동신' compare as equal; so do '주공9단지' and '주공9'."""
    s=re.sub(r'\(.*?\)|\s|[·.\-]','',name)
    s=re.sub(r'(주택)?(재건축|재개발)?(정비)?(사업)?(구역|지구)?$','',s)
    s=re.sub(r'아파트|맨션|맨숀','',s)
    return re.sub(r'제?(\d+)(차|단지)?(?=$)',r'\1',s)
def names(zone):
    """'개포주공6,7단지' is two complexes."""
    m=re.fullmatch(r'(.*?\D)(\d+)((?:[,·~]\s?\d+)+)(차|단지)?(.*)',zone)
    if not m or '~' in m[3]:return [key(zone)]
    return [key(f'{m[1]}{n}{m[4] or ""}{m[5]}') for n in [m[2]]+re.findall(r'\d+',m[3])]

NAMED=re.compile(r'아파트|맨션|맨숀|빌라|연립|주공|시영|단지|\d차')
NUMERAL='일이삼사오육칠팔구'
def stems(town,towns=()):
    """What a zone may call the town: '범어동' and '범어리' as '범어', '양평동1가' as '양평동' and '양평',
    '이도이동' as '이도' where the district has an '이도일동' as well."""
    a=re.sub(r'(동|리|\d가)$','',town);out={a}
    if a!=town and a.endswith('동'):out.add(a[:-1])
    m=re.fullmatch(rf'(.+)[{NUMERAL}]동',town)
    if m and any(t!=town and re.fullmatch(re.escape(m[1])+rf'[{NUMERAL}]동',t) for t in towns):out.add(m[1])
    return {x for x in out if len(x)>1}
def said(town,name,bases=None):
    """Every way a zone could name this complex, without and with its town: '2차한양' as '한양2', '현대(고덕)' as '고덕현대',
    '삼호가든맨션(5차)' as '삼호가든5'."""
    k=key(name);flat=re.sub(r'\s|아파트','',name);one={k,k.replace('신시가지','')}
    if m:=re.fullmatch(r'(\d+)차(\D+)',flat):one.add(m[2]+m[1])
    if m:=re.fullmatch(r'(.+?)\((\D+)\)',flat):one.add(m[2]+key(m[1]))
    if m:=re.fullmatch(r'(.+?)\((\d+)(차|단지)\)',flat):one.add(key(m[1])+m[2])
    one={x for x in one if len(x)>1}
    return one,{b+x for b in {town}|(stems(town) if bases is None else bases) for x in one}
def aliases(town,name):
    plain,full=said(town,name);return plain|full
def several(text):
    """'남도,라일락,성남,황실' and '동주·선아아파트' are complexes listed by name. A list of numbers ('주공6,7단지') is left to names()."""
    parts=[key(p) for p in re.split(r'[,·]',re.sub(r'\(.*','',text))]
    return parts if len(parts)>1 and all(len(re.sub(r'\d','',p))>1 for p in parts) else []
def ways(zone,kind,district,places=()):
    """The readings of a zone name, most literal first: [(text, [names that must each be one complex], whether they are a list of names)].

    '금곡2(서울아파트)' carries the name of the complex inside of the brackets. A reconstruction zone is about named buildings: behind
    a zone that is only a place and a number the brackets count whatever they say ('수성구29(범어목련)', not '미성아파트(관악)'),
    and a list of names is taken apart. The name of the city or ward in front is not part of the complex ('오산원동주공',
    '과천주공5단지', '수지한성'), nor is the number of a planning district ('제3지구삼익비치')."""
    fronts=[w[:-1] for w in district.split() if len(w)>2 and w[-1] in '시군구']
    inner=re.search(r'\(([^()]+)\)?$',zone);about=[zone]
    coded=re.sub(r'[\d\-]+$','',key(zone)) in set(places)|set(fronts)|{f+'구' for f in fronts}
    if inner and (NAMED.search(inner[1]) or kind=='재건축' and coded):
        about.append(inner[1])
        if kind=='재건축' and (bare:=re.sub(r'^제?\d+(지구|구역)','',inner[1]))!=inner[1]:about.append(bare)
    if kind!='재건축':about=[a for a in about if NAMED.search(re.sub(r'\(.*','',a))]
    out=[(a,names(a),False) for a in about]
    if kind=='재건축':out+=[(a,several(a),True) for a in about if several(a)]
    for a,wants,listed in list(out):
        for f in fronts:
            if all(w.startswith(f) and len(re.sub(r'\d','',w[len(f):]))>1 for w in wants):out.append((a,[w[len(f):] for w in wants],listed))
    return out
def rows_of_one(rows):
    """Whether the rows are one complex that the register keeps building by building ('염광(1,2,3,4동)', '염광(6,7,9)', '월송(가동)'):
    one town, one name, and in the brackets buildings, not the lot the register adds to tell two complexes apart ('우성(23)')."""
    heads={head(r) for r in rows}
    return len(heads)==1 and None not in heads and len(rows)>1
def head(row):
    town,lot,name,n=row;m=re.fullmatch(r'(.+?)\(([^()]+)\)',re.sub(r'\s','',name))
    return (town,key(m[1])) if m and m[2] not in (lot,lot.split('-')[0]) and re.fullmatch(r'(\d+|[가-힣])동?([,~](\d+|[가-힣])동?)*',m[2]) else None
def join(zone,homes,kind='',planned=0,district=''):
    """Lots of the complexes this zone is about. homes: [(town, lot, name, year, homes)] of one district.

    Each name must point to exactly one lot; a home built after 2005 only shares the name.
    A redevelopment zone is named after its town, so there only a name that says "apartment" counts.
    Complexes listed by name stand side by side: they must share a town, and the plan is held against all of them together."""
    towns={h[0] for h in homes};base={t:stems(t,towns) for t in towns};every=towns|{x for b in base.values() for x in b}
    parts=towns|{re.sub(r'(동|리|\d가)$','',t) for t in towns}
    town0=around(zone,towns);inner=re.search(r'\(([^()]+)\)?$',zone);place=key(inner[1]) if inner else ''
    # '신동아아파트(양평)' says where it stands.
    only={t for t in towns if place and (place==t or place in base[t])}
    def found(one,want,lower):
        # '용해2' is a part of the town, not a complex.
        if len(want)<2 or re.sub(r'\d+$','',want) in parts:return {}
        rows=[(town,lot,name,n or 0) for town,lot,name,year,n in homes if lot and year and year<=2005
            and not (one is not zone and town0 and town not in town0 and not any(want.startswith(x) for x in base[town]))
            and not (one is zone and only and town not in only)]
        same=[];tail=[];phase=[]
        for r in rows:
            plain,full=said(r[0],r[2],base[r[0]])
            if want in plain|full:same.append(r)
            elif any(want.endswith(q) and want[:-len(q)]+b not in every for b in {r[0]}|base[r[0]] for x in plain if (q:=b+x)):tail.append(r)
            elif any(re.fullmatch(re.escape(want)+r'\d+',a) for a in plain|full):phase.append(r)
        # A block far smaller or larger than the plan is another one of the same name.
        fits=lambda r:not planned or lower*planned<=r[3]<=1.3*planned
        hit={};whole={}
        def total(rows):
            for r in rows:whole[r[0],r[1]]=whole.get((r[0],r[1]),0)+r[3]
            return whole if not planned or sum(whole.values())<=1.3*planned else {}
        if same:
            big=list(filter(fits,same))
            for r in big:hit[r[0],r[1]]=max(r[3],hit.get((r[0],r[1]),0))
            # The rows of one complex count together, the small ones as well.
            if len(hit)>1 and rows_of_one(big):hit=total([r for r in same if head(r)==head(big[0])])
            elif len(hit)!=1:hit={}
        elif tail:
            # '송탄서정주공3단지' is 주공3 of 서정동, '신반포궁전' is 궁전 of 반포동: the town and the name close the zone name.
            for r in filter(fits,tail):hit[r[0],r[1]]=max(r[3],hit.get((r[0],r[1]),0))
            if len(hit)!=1:hit={}
        elif planned and len(phase)>1 and len({(r[0],r[1].split('-')[0]) for r in phase})==1:
            # '원동주공아파트' where the register has 원동주공1 and 원동주공2 on one lot: the zone is all of them.
            hit=total(phase)
        return hit
    for one,wants,listed in ways(zone,kind,district,every):
        # Several names are first held to the plan one by one, as a single name is, then together.
        for lower in ([0] if listed else [.1,0] if len(wants)>1 and planned else [.1]):
            out={}
            for want in wants:
                hit=found(one,want,lower)
                if not hit:out={};break
                out.update(hit)
            size=sum(out.values())
            if out and lower==0 and (len({t for t,_ in out})>1 or planned and size>1.3*planned):continue
            if out and (not planned or size>=.15*planned):return sorted(out)
    return []
def around(zone,towns):
    """Town names the zone name starts with: '미아제4-1' is somewhere in 미아동. The longest one wins."""
    z=re.sub(r'\s','',zone);hit=[(t,len(t) if z.startswith(t) else max(len(b) for b in stems(t,towns) if re.match(re.escape(b)+r'(제?\d|동|재정비|촉진|구역|지구|\(|$)',z)))
        for t in towns if z.startswith(t) or any(re.match(re.escape(b)+r'(제?\d|동|재정비|촉진|구역|지구|\(|$)',z) for b in stems(t,towns))]
    top=max((n for _,n in hit),default=0);return sorted(t for t,n in hit if n==top)
def ward(sigungu):
    """'안양만안구' -> '안양시 만안구'; the yearly file leaves the city mark out."""
    m=re.fullmatch(r'(안양|안산|창원|천안|고양|포항|전주|청주|성남|수원|용인|부천|화성)시?\s*(.+구)',sigungu);return f'{m[1]}시 {m[2]}' if m else '' if sigungu.startswith('세종') else sigungu
def build(country,country_day,city,places,homes):
    """{district: {town code: {lot: [stage, kind, zone, planned homes, checked day, designated day]}}} and how many zones found their complex.

    homes: {district: {town code: [town, [[lot, name, kind, buildings, homes, 'YYYYMM', …], …]]}}"""
    rows=[(r[0],ward(r[1]),*r[2:],'',country_day) for r in country]+[r for r in city if r[7]]
    out={};lost=[];hit=0
    for sido,sigungu,zone,stage,kind,plan,named,day in rows:
        codes=places.districts(f'{sido} {sigungu}')
        if not codes:lost.append(f'{sido} {sigungu}');continue
        flat=[(c,code,t[0].split(' ')[-1],x[0],x[1],int(x[5][:4]) if x[5] else 0,x[4]) for c in codes for code,t in homes.get(c,{}).items() for x in t[1]]
        lots=join(zone,[f[2:] for f in flat],kind,plan,sigungu)
        if not lots:continue
        hit+=1
        for c,code,town,lot,*_ in flat:
            if (town,lot) not in lots:continue
            spot=out.setdefault(c,{}).setdefault(code,{});old=spot.get(lot)
            # A city keeps its own table newer than the yearly file, but leaves the kind of project out.
            if not old or day>old[4]:spot[lot]=[stage,kind or (old[1] if old else ''),zone,plan or (old[3] if old else 0),day,named]
    for c in list(out):
        for code in list(out[c]):
            # A finished project says nothing about the homes that stand now.
            left={k:v for k,v in sorted(out[c][code].items()) if v[0]!='해산과 청산'}
            if left:out[c][code]=left
            else:del out[c][code]
    return {c:t for c,t in out.items() if t},hit,lost

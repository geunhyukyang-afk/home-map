"""Official stages of reconstruction and redevelopment zones, joined to complexes only when the name leaves no doubt.

The sources have no coordinates and no complex code. A zone that matches nothing is still a zone:
the absence of a match never means that a home is outside of one."""
import csv,io,re

RULE=1  # raise when the matching changes, so the same edition is joined again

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
def aliases(town,name):
    """Every way a zone could name this complex: with or without its town, '2차한양' as '한양2', '현대(고덕)' as '고덕현대'."""
    k=key(name);base=re.sub(r'(동|\d가)$','',town);one={k,k.replace('신시가지','')}
    if m:=re.fullmatch(r'(\d+)차(\D+)',re.sub(r'\s|아파트','',name)):one.add(m[2]+m[1])
    if m:=re.fullmatch(r'(.+?)\((\D+)\)',re.sub(r'\s|아파트','',name)):one.add(m[2]+key(m[1]))
    one={x for x in one if len(x)>1}
    return one|{town+x for x in one}|{base+x for x in one if len(base)>1}
def join(zone,homes,kind='',planned=0):
    """Lots of the complexes this zone is about. homes: [(town, lot, name, year, homes)] of one district.

    Each name must point to exactly one lot; a home built after 2005 only shares the name.
    A redevelopment zone is named after its town, so there only a name that says "apartment" counts.
    '금곡2(서울아파트)' carries the name of the complex inside of the brackets."""
    inner=re.search(r'\(([^()]+)\)?$',zone);about=[zone]
    if inner and NAMED.search(inner[1]):about.append(inner[1])
    if kind!='재건축':about=[a for a in about if NAMED.search(re.sub(r'\(.*','',a))]
    for one in about:
        out=set();size=0
        for want in names(one):
            hit={};towns={h[0] for h in homes};town0=around(zone,towns)
            # '용해2' is a part of the town, not a complex.
            place=re.sub(r'\d+$','',want) in towns|{re.sub(r'(동|\d가)$','',t) for t in towns}
            if len(want)>1 and not place:
                for town,lot,name,year,n in homes:
                    n=n or 0
                    # A block far smaller or larger than the plan is another one of the same name.
                    if not lot or not year or year>2005 or planned and not .1*planned<=n<=1.3*planned:continue
                    if one is not zone and town0 and town not in town0 and not want.startswith(re.sub(r'(동|\d가)$','',town)):continue
                    if want in aliases(town,name):hit[town,lot]=max(n,hit.get((town,lot),0))
            if len(hit)!=1:out=set();break
            out|=set(hit);size+=sum(hit.values())
        if out and (not planned or size>=.15*planned):return sorted(out)
    return []
def around(zone,towns):
    """Town names the zone name starts with: '미아제4-1' is somewhere in 미아동. The longest one wins."""
    z=re.sub(r'\s','',zone);hit=[t for t in towns if z.startswith(t) or len(b:=re.sub(r'(동|\d가)$','',t))>1 and re.match(re.escape(b)+r'(제?\d|동|재정비|촉진|구역|지구|\(|$)',z)]
    top=max(map(len,hit),default=0);return sorted(t for t in hit if len(t)==top)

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
        lots=join(zone,[f[2:] for f in flat],kind,plan)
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

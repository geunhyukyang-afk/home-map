"""Building facts from the public building register (건축물대장 표제부) for the homes the app lists.

Villas and small complexes have no management office, so this register is the only official source for them."""
import collections,re
if __package__:from .build import number
else:from build import number

# More spaces a home than this, the same in every building of a lot, is the complex's total written again.
CROWDED=3
FRAME={'철근콘크리트구조':'철근콘크리트','일반철골구조':'철골','철골철근콘크리트구조':'철골철근콘크리트','벽돌구조':'벽돌','블록구조':'블록'}

def jibun(r):
    """'산24-19' from the register's own lot fields."""
    a,b=number(r.get('bun')),number(r.get('ji'))
    return ('산' if str(r.get('platGbCd'))=='1' else '')+str(a or 0)+(f'-{b}' if b else '')
def ask(lot):
    """'산24-19' -> the query for that one lot."""
    m=re.fullmatch(r'(산)?\s*(\d+)(?:-(\d+))?',lot)
    return m and dict(platGbCd=1 if m[1] else 0,bun=m[2].zfill(4),ji=(m[3] or '0').zfill(4))

def summary(rows):
    """One lot. Only main buildings people live in count; a shop building on the same lot says nothing about the home."""
    main=[r for r in rows if str(r.get('mainAtchGbCd'))=='0']
    live=[r for r in main if (number(r.get('hhldCnt')) or 0)+(number(r.get('fmlyCnt')) or 0)+(number(r.get('hoCnt')) or 0)>0
        and re.search('공동주택|단독주택|업무시설|근린생활',str(r.get('mainPurpsCdNm')))]
    live=[r for r in live if '공동주택' in str(r.get('mainPurpsCdNm'))] or live
    if not live:return None
    num=lambda k:[number(r.get(k)) or 0 for r in live]
    up=[n for n in num('grndFlrCnt') if n];used=sorted(d[:6] for r in live if re.fullmatch(r'(19|20)\d{6}',d:=str(r.get('useAprDay') or '').strip()))
    spaces=[sum(number(r.get(k)) or 0 for k in ('indrMechUtcnt','oudrMechUtcnt','indrAutoUtcnt','oudrAutoUtcnt')) for r in live]
    park=sum(spaces);homes=sum(num('hhldCnt'))
    # Some complexes write the spaces of the whole complex into the entry of every building (2,892 nine times over).
    if len(live)>1 and len(set(spaces))==1 and homes and park>homes*CROWDED:park=spaces[0]
    frames=collections.Counter(FRAME.get(s,s) for r in live if (s:=str(r.get('strctCdNm') or '').strip()) and s!='기타구조')
    quake={str(r.get('rserthqkDsgnApplyYn') or '').strip() for r in live}
    out=dict(d=len(live),top=max(up,default=0) or None,tlo=min(up) if up and min(up)!=max(up) else None,low=max(num('ugrndFlrCnt')) or None,
        lift=sum(num('rideUseElvtCnt')),hh=homes or None,
        # The spaces of a complex with several buildings are kept in another part of the register.
        park=park or None,u=used[0] if used else None,frame=frames.most_common(1)[0][0] if frames else None,quake=1 if quake=={'1'} else None)
    return {k:v for k,v in out.items() if v is not None}

def repeated(fact):
    """A fact that looks like the complex's spaces added up once for every building: over three a home and a multiple
    of the buildings. Facts written before `summary` told such entries apart are like this, and the lot is asked again."""
    d,park,hh=fact.get('d') or 1,fact.get('park') or 0,fact.get('hh') or 0
    return d>1 and hh and park>hh*CROWDED and park%d==0

def gather(town,lots,call,size=100):
    """{lot: rows} for the wanted lots of one town. Reads the whole town when that takes fewer calls than one per lot.

    call(town, page, **lot) -> (total, rows)"""
    lots=set(lots);got={l:[] for l in lots}
    def keep(rows):
        for r in rows:
            if (l:=jibun(r)) in lots:got[l].append(r)
    if len(lots)>1:
        total,rows=call(town,1);pages=-(-total//size);keep(rows)
        if pages-1<=len(lots):
            seen=len(rows)
            for p in range(2,pages+1):
                _,rows=call(town,p);keep(rows);seen+=len(rows)
            if seen<total:raise ValueError('short town')
            return got
        got={l:[] for l in lots}
    for l in sorted(lots):
        q=ask(l)
        if not q:continue
        page=1;seen=0
        while True:
            total,rows=call(town,page,**q);seen+=len(rows);keep(rows);page+=1
            if seen>=total or not rows:break
    return got

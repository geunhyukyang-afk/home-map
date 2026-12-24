"""Adds the official household count and building heights to each complex.

Source: app/facts/homes and app/facts/floors (Korea Real Estate Board complex register).
The matching rules are the ones the app uses on the complex screen, so both show the same register entry.
Nothing is written when the match is not certain.
"""
import glob,html,json,re
from functools import lru_cache
from pathlib import Path

@lru_cache(None)
def table(kind,sg):
    try:return json.loads(Path(f'app/facts/{kind}/{sg}.json').read_text())
    except (OSError,ValueError):return {}

def plain(name):
    return re.sub(r'[\s()\[\]·,.\-]|아파트|단지','',html.unescape(str(name or ''))).lower()

def find(e,villa):
    if not e.get('jb'):return None
    words=e['rg'].split(' ');last=words[-1];dong=' '.join(words[2:])
    town=[(name,x) for name,rows in table('homes',e['sg']).values() if name.split(' ')[-1]==last for x in rows if (x[2]!=1)==villa]
    hits=[h for h in town if h[1][0]==e['jb']]
    if len({n for n,_ in hits})>1:hits=[h for h in hits if h[0]==dong]
    if len(hits)>1:hits=[h for h in hits if plain(h[1][1])==plain(e['n'])]
    if not hits:return by_name(e,town,dong,villa)
    return hits[0][1] if len(hits)==1 else None

def by_name(e,town,dong,villa):
    """The register entry of a complex whose lot the register does not carry (new complexes sold under a block number) cannot be found
    by the lot of the sale. It is taken by name when the town has one complex of exactly this name, built in the same year, and the
    register either has no lot or, for an apartment complex, a lot with the same main number (산51-18 for 산51-19). The rule is the
    app's (factByName in index.html)."""
    if len({n for n,_ in town})>1:town=[h for h in town if h[0]==dong]
    me=plain(e['n']);same=[x for _,x in town if plain(x[1])==me] if len(me)>1 else []
    if len(same)!=1:return None
    x=same[0];year=int(str(x[5] or '0')[:4] or 0);main=lambda t:str(t or '').split('-')[0]
    near=not x[0] or not villa and bool(re.search(r'\d',main(x[0]))) and main(x[0])==main(e['jb'])
    return x if e.get('yr') and year and abs(e['yr']-year)<=1 and near else None

@lru_cache(None)
def offices(sg):
    """Officetel rent reports of the district: (name, town, year built). Written by auto/rent.py."""
    try:rows=json.loads(Path(f'app/rent/mo{sg}.json').read_text())['n'].values()
    except (OSError,ValueError,KeyError):return frozenset()
    return frozenset((plain(r[1]),r[0].split(' ')[-1],r[2]) for r in rows if len(r)>2 and r[2] and plain(r[1]))

def mixed(e):
    """True when officetel units are reported in a building of the same name, town and year."""
    return (plain(e['n']),e['rg'].split(' ')[-1],e.get('yr')) in offices(e['sg'])

def digits(text):return set(re.findall(r'\d+',str(text or '')))
def bare(text):return re.sub(r'맨션|타운|빌라|주택|\d+차?|[a-z]?동$','',plain(text))
def other(a,b):
    """Whether two names point at different complexes: no number in common (금호1, 금호6), or without numbers neither name inside the other."""
    p,q=digits(a),digits(b)
    if p and q:return not p&q
    u,v=bare(a),bare(b);return not u or not v or not (u in v or v in u)

def alike(p,q):return abs(p-q)<=max(5,p*.05)

def towns(e):
    """Legal-town codes of the complex: the app's townCodes (home-facts.js)."""
    words=e['rg'].split(' ');last=words[-1];dong=' '.join(words[2:])
    hits=[(c,v) for c,v in table('homes',e['sg']).items() if v[0].split(' ')[-1]==last]
    if len({v[0] for _,v in hits})>1:
        # Two towns of one name in a district (화원읍 본리리, 옥포읍 본리리): the region text decides, else the one town that has the lot.
        named=[h for h in hits if h[1][0]==dong];lot=[h for h in hits if any(r[0]==e.get('jb') for r in h[1][1])]
        hits=named or (lot if len(lot)==1 else [])
    return {c for c,_ in hits}

def twin(m,e,codes):
    """The office carries the exact name and size of a registered complex on another lot of the town: it is that complex's office
    (e편한세상 평내 메트로원 typed on lot 661 belongs to lot 667)."""
    homes=table('homes',e['sg'])
    return bool(m.get('hh')) and any(r[0]!=e.get('jb') and r[4] and alike(r[4],m['hh']) and plain(r[1])==plain(m['n']) for c in codes for r in homes[c][1])

def named(e,codes,x=None):
    """An office typed on another lot than the sale reports use (rebuilt complexes, 산 lots: 서초그랑자이 is sold on 1757, its office says 1335).
    Linked only when it is the one office of the town with exactly this name and the same number of homes; a complex newer than the
    register, whose homes are not known, needs the same year built. With another number of homes it is still the complex's office when
    the register entry `x` was approved for use in the same month and the office answers for more homes (rented blocks, a block on the
    lot next door). Should another complex stand on the lot the office typed, the two together must make the office's count
    (238 homes on 1560-61 and 136 on 1560-62 under one office of 374). The rule is the app's (namedOffice in home-facts.js)."""
    me=plain(e['n']);rows=[m for m in table('managed',e['sg']) or [] if m['b'] in codes and plain(m['n'])==me] if len(me)>1 else []
    if len(rows)!=1:return None
    m=rows[0];year=int(str(m.get('u') or '0')[:4] or 0);hh=x[4] if x else None
    if not (hh and m.get('hh')):return m if e.get('yr') and year and abs(e['yr']-year)<=1 else None
    if alike(hh,m['hh']):return m
    if not (x[5] and x[5]==m.get('u') and m['hh']>hh):return None
    town=table('homes',e['sg']).get(m['b'])
    beside=[r for r in (town[1] if town else []) if r[2]==1 and r[0]==m['l'] and r[0]!=e.get('jb')] if m.get('l') else []
    return m if not beside or alike(hh+sum(r[4] or 0 for r in beside),m['hh']) else None

def care(e,x=None):
    """Heating and parking reported by the management office. Used only when one complex has this town and lot.
    An office of another complex on the lot is left out (장미3차 where the register has 장미2차): it carries another name and either
    answers for under two thirds of the registered homes (`x`) and was built in another month, or is the `twin` of a complex on another lot.
    Without an office on the lot the one of the same name is used (`named`). The rules are the app's (home-facts.js)."""
    codes=towns(e)
    rows=[m for m in table('managed',e['sg']) or [] if m['b'] in codes and m['l']==e.get('jb')]
    if len(rows)>1:rows=[m for m in rows if plain(m['n'])==plain(e['n'])]
    m=rows[0] if len(rows)==1 else None
    if m and other(m['n'],e['n']) and other(m['n'],x[1] if x else e['n']) and (
        bool(x and m.get('hh') and x[4] and m['hh']*1.5<x[4] and m.get('u') and x[5] and m['u']!=x[5]) or twin(m,e,codes)):m=None
    return m or named(e,codes,x)

def lot(e,x):
    """What the building register has for this very lot (app/facts/ledger), or None. Left out when its count of homes is not the
    complex's, since another building of the lot was mixed in. The rule is the app's (home-facts.js)."""
    found=[v for v in ((table('ledger',e['sg']).get(c) or {}).get(e.get('jb')) for c in towns(e)) if v]
    l=found[0] if len(found)==1 else None;hh=x[4] if x else None
    return None if l and hh and l.get('hh') and abs(l['hh']-hh)>max(1,hh*.05) else l

def count(m,x,top,sg):
    """Homes the office answers for. Offices type the number by hand and some are wrong (9 for 554, 2610 for 261):
    app/facts/fees carries the count set right as an eighth value, or 0 for a complex whose count cannot be right.
    Then, and when the number needs more than fifty homes on every floor of every building, the register's count is used."""
    fee=table('fees',sg).get(m.get('k'));n=m.get('hh') or 0
    if isinstance(fee,list) and len(fee)>7 and fee[7]:return fee[7]
    if not n or fee==0 or m.get('d') and top>=5 and n>max(m['d'],x[3] or 0 if x else 0)*top*50:return x[4] or 0 if x else 0
    return n

def attach(e,villa=False):
    for k in ('hh','top','tlo','mx','heat','park'):e.pop(k,None)
    if mixed(e):e['mx']=1
    x=find(e,villa)
    m=None if villa else care(e,x)
    if m and re.match('(개별|지역|중앙)난방$',m.get('heat') or ''):e['heat']=m['heat']
    if not x:
        # A complex newer than the register has only what its own office reports.
        n=count(m,None,(m.get('top') or 0) if (m.get('top') or 0)<=85 else 0,e['sg']) if m else 0
        if n and m.get('park') and m['park']/n<=6:e['park']=int(m['park']*100/n)/100
        return False
    if x[4]:e['hh']=x[4]
    h=table('floors',e['sg']).get(x[7])
    # Spaces per household, rounded down so that it never looks roomier than reported. The spaces are divided by the homes
    # the same office answers for. Above six a home the lot is shared with shops or a number was typed wrong, so nothing is written.
    n=count(m,x,h[0] if h else (m.get('top') or 0) if (m.get('top') or 0)<=85 else 0,e['sg']) if m else 0
    # An office found by name that answers for the lots next door as well: the register's parking of this very lot comes first.
    own=lot(e,x) if m and m['l']!=e.get('jb') and x[4] and m.get('hh') and not alike(x[4],m['hh']) else None
    if own and own.get('park'):
        if own['park']/x[4]<=6:e['park']=int(own['park']*100/x[4])/100
    elif n and m.get('park') and m['park']/n<=6:e['park']=int(m['park']*100/n)/100
    if h:
        sold=[t[1] for t in e['tr']]+[t[1] for z in e.get('sz',[]) for t in z[4]]
        # A sale above the registered height means the two sources disagree, so the height is not used.
        if h[0]>=max([f for f in sold if f] or [0]):
            e['top']=h[0]
            if h[1]!=h[0]:e['tlo']=h[1]
    return True

def refresh():
    done=total=0
    for f in sorted(glob.glob('app/nat/[0-9]*.json')+glob.glob('app/nat/v[0-9]*.json')+glob.glob('app/nat/u*.json')):
        rows=json.loads(Path(f).read_text());villa='/v' in f or '/uv' in f
        for e in rows:total+=1;done+=attach(e,villa)
        Path(f).write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
    return done,total

if __name__=='__main__':print('세대수와 층수를 이은 단지',*refresh())

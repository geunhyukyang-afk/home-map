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
    hits=[(name,x) for name,rows in table('homes',e['sg']).values() if name.split(' ')[-1]==last for x in rows if x[0]==e['jb'] and (x[2]!=1)==villa]
    if len({n for n,_ in hits})>1:hits=[h for h in hits if h[0]==dong]
    if len(hits)>1:hits=[h for h in hits if plain(h[1][1])==plain(e['n'])]
    return hits[0][1] if len(hits)==1 else None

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

def care(e,x=None):
    """Heating and parking reported by the management office. Used only when one complex has this town and lot.
    An office of another complex on the lot is left out (장미3차 where the register has 장미2차): it answers for under two thirds
    of the registered homes (`x`), was built in another month and carries another name. The rule is the app's (home-facts.js)."""
    last=e['rg'].split(' ')[-1];codes={c for c,(name,_) in table('homes',e['sg']).items() if name.split(' ')[-1]==last}
    rows=[m for m in table('managed',e['sg']) or [] if m['b'] in codes and m['l']==e.get('jb')]
    if len(rows)>1:rows=[m for m in rows if plain(m['n'])==plain(e['n'])]
    m=rows[0] if len(rows)==1 else None
    if m and x and m.get('hh') and x[4] and m['hh']*1.5<x[4] and m.get('u') and x[5] and m['u']!=x[5] and other(m['n'],e['n']) and other(m['n'],x[1]):return None
    return m

def count(m,x,top,sg):
    """Homes the office answers for. Offices type the number by hand and some are wrong (9 for 554, 2610 for 261):
    app/facts/fees carries the count set right as an eighth value, or 0 for a complex whose count cannot be right.
    Then, and when the number needs more than fifty homes on every floor of every building, the register's count is used."""
    fee=table('fees',sg).get(m.get('k'));n=m.get('hh') or 0
    if isinstance(fee,list) and len(fee)>7 and fee[7]:return fee[7]
    if not n or fee==0 or m.get('d') and top>=5 and n>max(m['d'],x[3] or 0)*top*50:return x[4] or 0
    return n

def attach(e,villa=False):
    for k in ('hh','top','tlo','mx','heat','park'):e.pop(k,None)
    if mixed(e):e['mx']=1
    x=find(e,villa)
    if not x:return False
    if x[4]:e['hh']=x[4]
    m=None if villa else care(e,x)
    if m and re.match('(개별|지역|중앙)난방$',m.get('heat') or ''):e['heat']=m['heat']
    h=table('floors',e['sg']).get(x[7])
    # Spaces per household, rounded down so that it never looks roomier than reported. The spaces are divided by the homes
    # the same office answers for. Above six a home the lot is shared with shops or a number was typed wrong, so nothing is written.
    n=count(m,x,h[0] if h else (m.get('top') or 0) if (m.get('top') or 0)<=85 else 0,e['sg']) if m else 0
    if n and m.get('park') and m['park']/n<=6:e['park']=int(m['park']*100/n)/100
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

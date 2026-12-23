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

def care(e):
    """Heating and parking reported by the management office. Used only when one complex has this town and lot."""
    last=e['rg'].split(' ')[-1];codes={c for c,(name,_) in table('homes',e['sg']).items() if name.split(' ')[-1]==last}
    rows=[m for m in table('managed',e['sg']) or [] if m['b'] in codes and m['l']==e.get('jb')]
    if len(rows)>1:rows=[m for m in rows if plain(m['n'])==plain(e['n'])]
    return rows[0] if len(rows)==1 else None

def attach(e,villa=False):
    for k in ('hh','top','tlo','mx','heat','park'):e.pop(k,None)
    if mixed(e):e['mx']=1
    x=find(e,villa)
    if not x:return False
    if x[4]:e['hh']=x[4]
    m=None if villa else care(e)
    if m and re.match('(개별|지역|중앙)난방$',m.get('heat') or ''):e['heat']=m['heat']
    # Spaces per household, rounded down so that it never looks roomier than reported.
    if m and m.get('park') and m.get('hh'):e['park']=int(m['park']*100/m['hh'])/100
    h=table('floors',e['sg']).get(x[7])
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

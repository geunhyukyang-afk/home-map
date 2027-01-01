"""Quality gate for publishing real trades.

Every hour the fourteen-month window can lose its oldest month as a new one enters. A building whose
only reported trades were in the month that left is expected to drop out; everything else must stay.
So the gate compares the new set with the last published set on the months both windows share.
"""
import collections,json
import xml.etree.ElementTree as ET
from datetime import datetime,timedelta
from pathlib import Path
from xml.sax.saxutils import escape
from fetch import expected,KST
from paging import parse,validate_trades
from identity import identify


def published_at():
    """When the last set that passed the gate was built."""
    t=None
    try:t=(json.loads(Path('app/nat/status.json').read_text()).get('published') or {}).get('at')
    except (OSError,ValueError,AttributeError,TypeError):t=None
    if t is None:
        try:t=json.loads(Path('auto/x/published.json').read_text()).get('at')
        except (OSError,ValueError,AttributeError,TypeError):t=None
    try:return datetime.strptime(t,'%y.%m.%d %H:%M').replace(tzinfo=KST)
    except (TypeError,ValueError):return None


def dropped_files(now,codes,window):
    """Files of the previous published window that are not in today's window."""
    prev=published_at()
    if prev is None:prev=now.replace(day=1)-timedelta(days=1)
    inside=set(window)
    return [f for f in map(str,expected(prev,codes)) if f not in inside]


def keys_in(paths):
    """Building keys reported in these files, the same key build.py makes from today's window."""
    found=set()
    for f in paths:
        p=Path(f)
        try:
            _,n,rows=parse(p.read_bytes())
            if n!=len(rows):continue
            vl=p.parent.name=='xv'
            for it in rows:
                g=lambda k:escape((it.findtext(k) or '').strip())
                if g('cdealDay') or g('cdealType'):continue
                validate_trades(f,[it])
                if datetime(int(g('dealYear')),int(g('dealMonth')),int(g('dealDay'))).strftime('%Y%m')!=p.stem[-6:]:continue
                found.add((p.stem[:5],g('umdNm'),g('jibun'),g('mhouseNm' if vl else 'aptNm'),vl))
        except (OSError,ValueError,TypeError,ET.ParseError):continue
    return found


def rolled_out(paths,window_keys,OLD,start,now_ids=()):
    """Ids of last published buildings that only had trades in the month(s) that just left the window."""
    lost=set()
    for k in keys_in(paths)-set(window_keys):
        try:i0,_=identify(k[:4],k[4],OLD)
        except (KeyError,ValueError,TypeError):continue
        o=OLD.get(i0)
        if not o or i0 in now_ids or i0 in lost:continue
        # build.py keeps a building whose last reported trade is older than the window as it is.
        if o.get('identity') and o.get('exact') and o['tr'][-1][0][:5]<start:continue
        lost.add(i0)
    return lost


def check(seen,newcounts,OLD,lost=()):
    """Same thresholds as before, measured against the buildings the shifted window should keep."""
    base=len(OLD)-len(lost)
    if not seen or len(seen)<.95*base:return False
    oldcounts=collections.Counter(o['sg'] for i,o in OLD.items() if i not in lost)
    return not any(newcounts[k]==0 or (n>=20 and newcounts[k]<.8*n) for k,n in oldcounts.items())

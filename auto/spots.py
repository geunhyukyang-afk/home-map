"""Positions for complexes from app/facts/spots, whose source allows storing and republishing them."""
import importlib.util,json
from functools import lru_cache
from pathlib import Path

ROOT=Path('app/facts')
spec=importlib.util.spec_from_file_location('fact_spots',Path(__file__).with_name('facts')/'spots.py')
source=importlib.util.module_from_spec(spec);spec.loader.exec_module(source)

@lru_cache(None)
def towns():
    return source.codes({f.stem:json.loads(f.read_text()) for f in (ROOT/'homes').glob('*.json')})

@lru_cache(None)
def district(sg):
    try:return json.loads((ROOT/'spots'/f'{sg}.json').read_text())
    except OSError:return {}

@lru_cache(None)
def official():
    """Positions from the government address service (auto/facts/juso.py), once its keys are in the repository."""
    try:return json.loads((ROOT/'juso.json').read_text())
    except OSError:return {}

def spot(sg,town,jibun):
    """(lat, lon, kind) or None; kind 1 is the same lot or building, 2 an estimate between neighbours."""
    code=towns().get((sg,town)) or towns().get((sg,town.split()[-1]))
    return (district(sg).get(code) or {}).get(jibun) if code else None

def around(sg,town,jibun):
    """Middle of the lots that share the main number, when they all sit within 300 m of it, else None."""
    code=towns().get((sg,town)) or towns().get((sg,town.split()[-1]))
    main=(jibun or '').split('-')[0]
    lots=[p for k,p in ((district(sg).get(code) or {}) if code and main else {}).items() if k.split('-')[0]==main]
    if not lots:return None
    m=source.middle(lots)
    return m if max(source.metres(p,m) for p in lots)<=300 else None

def settle(e,town=None):
    """Give a complex the published position. A position from before this source is replaced too, because it came
    from a Kakao search that may not be kept; it stays only where nothing here matches or the match is clearly off.
    A match 300 to 500 m away, or one made from lots with the same main number, is marked as an estimate."""
    town=town or e.get('um') or e['rg'].split()[-1]
    p=spot(e['sg'],town,e.get('jb') or '')
    # The address service names the very lot, so it wins over an estimate or an old position however far apart they are.
    lot=official().get(e['sg'],{}).get(town,{}).get(e.get('jb') or '')
    if lot and not (p and p[2]==1):
        e.update(ll=lot[:],spot=1,um=town);return e
    old='ll' in e and not e.get('spot')
    # A position taken from here earlier goes too once the source no longer vouches for that lot.
    if not p and e.get('spot') and district(e['sg']):
        m=around(e['sg'],town,e.get('jb') or '') if e['spot']==2 else None
        if m:p=(*m,2)
        else:e.pop('ll',None);e.pop('spot')
    elif not p and old:
        m=around(e['sg'],town,e.get('jb') or '')
        if m:p=(*m,2)
    gap=source.metres(p,e['ll']) if p and old else 0
    if p and gap<=500:
        ll=[round(p[0],5),round(p[1],5)]
        doubt=gap>300 or e.get('spot')==2 and e['ll']==ll
        e.update(ll=ll,spot=2 if doubt else p[2],um=town)
    return e

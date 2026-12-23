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

def spot(sg,town,jibun):
    """(lat, lon, kind) or None; kind 1 is the same lot or building, 2 an estimate between neighbours."""
    code=towns().get((sg,town)) or towns().get((sg,town.split()[-1]))
    return (district(sg).get(code) or {}).get(jibun) if code else None

def settle(e,town=None):
    """Give a complex the published position. A position from before this source is replaced too, because it came
    from a Kakao search that may not be kept; it stays only where nothing here matches or the match is clearly off."""
    town=town or e.get('um') or e['rg'].split()[-1]
    p=spot(e['sg'],town,e.get('jb') or '')
    # A position taken from here earlier goes too once the source no longer vouches for that lot.
    if not p and e.get('spot') and district(e['sg']):e.pop('ll',None);e.pop('spot')
    if p and not('ll' in e and not e.get('spot') and source.metres(p,e['ll'])>300):e.update(ll=[p[0],p[1]],spot=p[2],um=town)
    return e

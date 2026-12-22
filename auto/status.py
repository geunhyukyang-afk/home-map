"""Publish how far the hourly collection has come. Counts of received files are kept apart from verified ones."""
import json,os,time
from datetime import datetime
from pathlib import Path
from fetch import expected,KST
from paging import parse

def load(path,default):
    try:return json.loads(Path(path).read_text())
    except (OSError,ValueError):return default

def main():
    codes=json.load(open('auto/codes.json'));wanted=list(expected(datetime.now(KST),codes))
    kinds={'x':'apt','xv':'villa'}
    got={k:0 for k in kinds.values()};need=dict(got);places={k:set() for k in kinds.values()};missing=set()
    for p in wanted:
        kind=kinds[p.parent.name];need[kind]+=1
        try:_,n,rows=parse(p.read_bytes());assert n==len(rows)
        except Exception:missing.add(p.stem[:5]);continue
        got[kind]+=1
        name='aptNm' if kind=='apt' else 'mhouseNm'
        for r in rows:
            if (r.findtext('cdealType') or r.findtext('cdealDay') or '').strip():continue
            places[kind].add((p.stem[:5],r.findtext('umdNm'),r.findtext('jibun'),r.findtext(name)))
    now=datetime.now(KST);published=load('auto/x/published.json',None)
    done=not missing
    out=dict(at=now.strftime('%y.%m.%d %H:%M'),done=done,ok=os.getenv('JOB_OK','true')=='true',
        regions=[len(codes)-len(missing),len(codes)],got=got,need=need,places={k:len(v) for k,v in places.items()},published=published)
    Path('app/nat/status.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
    print(json.dumps(out,ensure_ascii=False))
main()

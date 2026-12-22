"""Keep existing favorite IDs when the stored building and transaction agree."""
import hashlib,json
def identify(k,villa,prior):
    cd,umd,jb,name=k
    ref=hashlib.sha256(json.dumps([cd,umd,jb,name,villa],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    old='n'+hashlib.md5('|'.join(k).encode()).hexdigest()[:7]
    modern='n'+ref[:32]
    for candidate in (modern,old):
        row=prior.get(candidate)
        if row is None:continue
        if row.get('identity') not in (None,ref,ref[:32]):continue
        if (row['sg']==cd and row['n']==name and (row.get('ty')=='빌라')==villa
            and (not row.get('jb') or row['jb']==jb)):
            return candidate,ref
    if modern in prior:raise ValueError('conflicting full identity')
    return modern,ref

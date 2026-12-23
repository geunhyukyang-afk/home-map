"""Turn an address or an old district code into today's legal-district code. Never guess: no single match means None."""
import collections,re

MERGED={'광주광역시':'전남광주통합특별시','전라남도':'전남광주통합특별시','강원도':'강원특별자치도','전라북도':'전북특별자치도'}
SHORT={'서울':'서울특별시','부산':'부산광역시','대구':'대구광역시','인천':'인천광역시','대전':'대전광역시','울산':'울산광역시',
 '세종':'세종특별자치시','경기':'경기도','강원':'강원특별자치도','충북':'충청북도','충남':'충청남도','전북':'전북특별자치도',
 '전남광주':'전남광주통합특별시','광주':'전남광주통합특별시','전남':'전남광주통합특별시','경북':'경상북도','경남':'경상남도','제주':'제주특별자치도'}

def sido(name):
    name=SHORT.get(name,name)
    return MERGED.get(name,name)

class Places:
    """Built from the newest resident-registration file, whose codes are the current ones."""
    def __init__(self,rows):
        self.codes={};self.names={};self.towns=collections.defaultdict(set)
        for r in rows:
            code,s,g,t,ri=r['법정동코드'],sido(r['시도명']),r['시군구명'].strip(),r['읍면동명'].strip(),r['리명'].strip()
            self.codes[code]=(s,g,t,ri);self.names[code[:5]]=(s,g)
            self.towns[(s,t,ri)].add(code)
    def current(self,code,s,g,town,ri=''):
        """code: 10 digits as printed in the source. s, g, town, ri: the names beside it."""
        s=sido(s)
        if code[:5] in self.names:
            # A district code can be reused after a merger, so the province must agree too.
            return code if self.names[code[:5]][0]==s else None
        found=self.towns.get((s,town,ri),set())
        same={c for c in found if self.names[c[:5]][1]==g}
        if not same and g:
            # A city split into wards keeps its name in front: 화성시 -> 화성시 동탄구.
            same={c for c in found if self.names[c[:5]][1].startswith(g+' ')}
        pool=same or {c for c in found if c[:5] in NEW_WARDS.get((s,g),())}
        return pool.pop() if len(pool)==1 else None
    def districts(self,text):
        """'경기도 안산시 단원구 …' -> ['41273']; a city with wards but no ward in the text gives every ward."""
        w=(text or '').split();s=sido(re.sub(r'^(서울|부산|대구|인천|광주|대전|울산)시$',r'\1',w[0])) if w else ''
        for n in (2,1):
            g=' '.join(w[1:1+n]);hit=[c for c,v in self.names.items() if v[0]==s and g and (v[1]==g or v[1].startswith(g+' '))]
            if hit:return hit
            hit=[c for c in NEW_WARDS.get((s,g),()) if c in self.names]
            if hit:return hit
        return []
    def address(self,text):
        """'경기도 화성시 동탄구 오산동 12-3' -> (code, town, lot). Longest district name wins."""
        w=text.split()
        if not w:return None
        s=sido(w[0])
        for n in (2,1,0):
            g=' '.join(w[1:1+n]);rest=w[1+n:]
            if not rest:continue
            for ri in ((rest[1] if len(rest)>1 else ''),''):
                hit={c for c in self.towns.get((s,rest[0],ri),()) if self.names[c[:5]][1]==g}
                if not hit and n:hit={c for c in (self.current('00000'+'0'*5,s,g,rest[0],ri),) if c}
                if len(hit)==1:return hit.pop(),' '.join([rest[0]]+([ri] if ri else [])),' '.join(rest[2 if ri else 1:])
        return None

# Wards that were cut out of an older ward with a different name (인천, 2026년 7월).
NEW_WARDS={('인천광역시','중구'):('28125','28155'),('인천광역시','동구'):('28125',),('인천광역시','서구'):('28275','28290')}

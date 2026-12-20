"""Require a verified lot match before assigning a new building to a map point."""
import re, urllib.parse, urllib.request, urllib.error, json, time

def query(url, key):
    if not key.strip():
        raise RuntimeError('카카오 주소 확인 키 미설정')
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={'Authorization':'KakaoAK '+key.strip()})
            with urllib.request.urlopen(req,timeout=8) as r:
                doc=json.load(r)
            if not isinstance(doc.get('documents'),list):
                raise ValueError()
            return doc
        except urllib.error.HTTPError as err:
            if err.code in (401,403,429):
                raise RuntimeError('카카오 주소 확인 거부 또는 한도 도달') from None
        except (ValueError,OSError,AttributeError):
            pass
        time.sleep(attempt+1)
    raise RuntimeError('카카오 주소 확인 실패')

def locate(get, region, district, town, lot, code):
    lot=lot.strip()
    if not town or not re.fullmatch(r'(?:산\s*)?\d+(?:-\d+)?',lot):
        return None
    args=urllib.parse.urlencode({'query':f'{region} {district} {town} {lot}', 'analyze_type':'exact'})
    rows=get('https://dapi.kakao.com/v2/local/search/address.json?'+args)['documents']
    matches=set()
    for row in rows:
        a=row.get('address') or {}
        if not str(a.get('b_code','')).startswith(code) or a.get('region_3depth_name')!=town:
            continue
        found=('산' if a.get('mountain_yn')=='Y' else '')+a.get('main_address_no','')
        if a.get('sub_address_no'):found+='-'+a['sub_address_no']
        if found!=lot.replace(' ',''):continue
        lat,lon=float(a['y']),float(a['x'])
        if 32<lat<39 and 124<lon<132:matches.add((round(lat,5),round(lon,5)))
    return list(matches.pop()) if len(matches)==1 else None

"""Require a verified lot match before assigning a new building to a map point."""
import re, urllib.parse, urllib.request, urllib.error, json, time

class Refused(RuntimeError):
    """The key was rejected or its daily limit is spent, so asking again will not help."""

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
                raise Refused('카카오 주소 확인 거부 또는 한도 도달') from None
        except (ValueError,OSError,AttributeError):
            pass
        time.sleep(attempt+1)
    raise RuntimeError('카카오 주소 확인 실패')

def locate(get, region, district, town, lot, code):
    lot=lot.strip()
    if not town or not re.fullmatch(r'[0-9]{5}',code) or not re.fullmatch(r'(?:산\s*)?[0-9]+(?:-[0-9]+)?',lot):
        return None
    args=urllib.parse.urlencode({'query':f'{region} {district} {town} {lot}', 'analyze_type':'exact'})
    response=get('https://dapi.kakao.com/v2/local/search/address.json?'+args)
    meta=response.get('meta')
    rows=response.get('documents')
    # A partial response cannot prove that the lot has just one match.
    if not isinstance(rows,list) or not isinstance(meta,dict) or meta.get('is_end') is not True:
        return None
    if type(meta.get('total_count')) is not int or meta['total_count']!=len(rows):
        return None
    matches=set()
    for row in rows:
        if not isinstance(row,dict):return None
        a=row.get('address')
        if not isinstance(a,dict):return None
        legal=str(a.get('b_code',''))
        if not re.fullmatch(r'[0-9]{10}',legal) or not legal.startswith(code) or a.get('region_3depth_name')!=town:
            continue
        if a.get('mountain_yn') not in ('Y','N'):continue
        found=('산' if a['mountain_yn']=='Y' else '')+str(a.get('main_address_no',''))
        if a.get('sub_address_no'):found+='-'+str(a['sub_address_no'])
        if found!=re.sub(r'\s','',lot):continue
        try:lat,lon=float(a['y']),float(a['x'])
        except (KeyError,TypeError,ValueError,OverflowError):return None
        if not (32<lat<39 and 124<lon<132):return None
        matches.add((legal,lat,lon))
    if len(matches)!=1:return None
    _,lat,lon=matches.pop()
    return [round(lat,5),round(lon,5)]

"""What a management office wrote about its own homepage and about the walk to a bus stop and a station (K-apt).
These come one complex at a call, so the country takes days and each run does a share of it."""
import collections,json,re,threading,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor

BASIC,DETAIL='AptBasisInfoServiceV6/getAphusBassInfoV6','AptBasisInfoServiceV6/getAphusDtlInfoV6'
WALK={'5분이내':1,'5~10분이내':2,'10~15분이내':3,'15~20분이내':4,'20분초과':5}
HOST=re.compile(r'(?:[0-9a-z가-힣](?:[0-9a-z가-힣-]*[0-9a-z가-힣])?\.)+(?:[a-z]{2,10}|한국)')
# The front page of a service many complexes use is nobody's own homepage.
FRONT={'apti.co.kr','aptner.com','aptner.co.kr','ma-um.co.kr','kohom.co.kr','kohom.or.kr','gamis.or.kr','joyapt.com','raybol.net','aptree.kr','aptree.co.kr','in-apt.co.kr','xisnd.co.kr',
    'i-sh.co.kr','apt.co.kr','aptgate.co.kr','okhomeapt.co.kr','aptstory.com','aptnet.co.kr','aptsaram.co.kr','apthome.co.kr','onlineapt.co.kr','hebibi.com','movill.net','postown.net',
    'k-apt.go.kr','openapt.go.kr','openapt.seoul.go.kr','lh.or.kr','myhome.go.kr','drapt.com','r114.com','kbland.kr','land.naver.com','naver.com','daum.net','nate.com','kakao.com',
    'cafe.naver.com','cafe.daum.net','blog.naver.com','band.us','google.com','google.co.kr','facebook.com','instagram.com','youtube.com'}

class Refused(Exception):
    """The service said no (key, daily share). Asking again today only repeats it."""

def caller(key,open=urllib.request.urlopen):
    """call(operation, complex code) -> the item of the answer. A short failure is tried again; a refusal is not."""
    def call(path,code):
        url='https://apis.data.go.kr/1613000/'+path+'?'+urllib.parse.urlencode(dict(kaptCode=code,serviceKey=key))
        for i in range(4):
            try:
                with open(url,timeout=15) as r:doc=json.loads(r.read())['response']
                if doc['header']['resultCode']!='00':raise ValueError('result code')
                return doc['body'].get('item') or {}
            except urllib.error.HTTPError as e:
                text=e.read(600).decode('utf-8','replace')
                if e.code in (401,403,429) or 'LIMITED' in text:raise Refused(f'HTTP {e.code}'+(' 호출 한도' if 'LIMITED' in text or e.code==429 else '')) from None
            except (OSError,ValueError,KeyError,TypeError,AttributeError):pass
            time.sleep(.5+i)
        raise RuntimeError('no answer')
    return call

def homepage(text):
    """'http://host/path' as the office wrote it, or ''. A mail address belongs to a person and is never kept."""
    t=(text or '').strip()
    if not t or '@' in t or re.search(r'\s',t):return ''
    m=re.fullmatch(r'(?i)(https?://)?([^/?#:]+)(:\d{2,5})?([/?#][0-9a-z\-._~/?#!$&()*+,;=%:]*)?',t)
    if not m or not HOST.fullmatch(m[2].lower()):return ''
    path=re.sub(r'/{2,}','/',m[4] or '')
    return (m[1] or 'http://').lower()+m[2].lower()+(m[3] or '')+('' if path=='/' else path)

def front(url):
    """'apti.co.kr' for a homepage that is only a host, '' when it points inside a site."""
    rest=url.split('://',1)[-1]
    return '' if not url or re.search(r'[/?#]',rest) else re.sub(r'^www\.','',rest.split(':')[0])

def lines(text):
    """'1호선, 4호선' without repeats. More than four means every box was ticked, which says nothing."""
    out=[]
    for w in (x.strip() for x in (text or '').split(',')):
        if w and w not in out:out.append(w)
    return ', '.join(out) if len(out)<=4 else ''

def station(text):
    """The station as written, only tidied: '회룡역,범골역' -> '회룡역, 범골역'. Too long or without a letter is left out."""
    t=re.sub(r'\s+',' ',re.sub(r'\s*[,/·]\s*',', ',text or '')).strip(' ,.')
    return t if re.search('[가-힣]',t) and len(t)<=20 else ''

def row(basic,detail,month):
    """[month asked, homepage, walk to a bus stop, walk to a station, lines, station]. A walk is 1 (within 5 minutes) to 5
    (over 20), 0 when not written. Empty values at the end are cut, so [month] alone means asked and nothing written."""
    walk=lambda k:WALK.get((detail.get(k) or '').strip(),0)
    out=[month,homepage(basic.get('kaptUrl')),walk('kaptdWtimebus'),walk('kaptdWtimesub'),lines(detail.get('subwayLine')),station(detail.get('subwayStation'))]
    if not out[3]:out[4:]=['','']  # lines without a walking time say nothing about this home
    while len(out)>1 and not out[-1]:out.pop()
    return out

def common(rows,known=()):
    """Hosts to leave out: front pages already known, and any bare host that three or more complexes wrote."""
    seen=collections.Counter(front(r[1]) for r in rows if len(r)>1 and r[1])
    return sorted(set(known)|FRONT|{h for h,n in seen.items() if h and n>=3})

def published(r,hosts):
    """The row without a homepage that is only the front page of a shared service."""
    if len(r)>1 and r[1] and front(r[1]) in hosts:
        r=[r[0],'']+r[2:]
        while len(r)>1 and not r[-1]:r.pop()
    return r

def queue(sizes,have,year):
    """Complex codes in the order to ask. Never asked come first, the most homes first: a day allows a limited number of calls,
    and this way the share of a day answers for the most households (the reversed code breaks ties across the country).
    After them the ones asked in the same month a year ago or before, the oldest first."""
    new=sorted((k for k in sizes if k not in have),key=lambda k:(-(sizes[k] or 0),k[::-1]))
    return new+sorted((k for k,v in have.items() if v[0]<=year),key=lambda k:(have[k][0],k))

def gather(call,codes,month,seconds,threads=4):
    """({code: row}, why some are missing). Stops asking when time is up or the service refuses; the rest waits for the next run."""
    end=time.monotonic()+seconds;stop=threading.Event();why=[]
    def one(k):
        if stop.is_set():return None
        if time.monotonic()>end:why.append('시간');return None
        try:return k,row(call(BASIC,k),call(DETAIL,k),month)
        except Refused as e:stop.set();why.append(str(e) or '거절');return None
        except Exception as e:why.append(type(e).__name__);return None
    with ThreadPoolExecutor(threads) as pool:got=dict(r for r in pool.map(one,codes) if r)
    return got,dict(collections.Counter(why))

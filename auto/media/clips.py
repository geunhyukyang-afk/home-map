"""동네마다 유튜브 맛집 영상과 데이트 코스 영상 찾기 결과를 미리 받아 둔다. 찾기는 하루 100번까지 무료라 90번만 쓴다.
유튜브 규칙: 받은 자료는 30일 안에 지우거나 새로 받는다. 그래서 옛 기록이 쌓이는 main에는 넣지 않고
clips 가지에 마지막 것 하나만 남긴다. 결과의 차례를 바꾸거나 다른 자료와 섞지 않는다."""
import html,json,os,re,sys,time,urllib.error,urllib.parse,urllib.request
from pathlib import Path

LIMIT,EACH,KEEP,AGAIN=90,8,25*86400,7*86400
API='https://www.googleapis.com/youtube/v3/search'
# 앱 첫 화면의 이름난 곳과 같은 이름을 쓴다.
TOWNS=['서울숲','연남동','북촌','석촌호수','광안리','행궁동','전주한옥마을','동성로']

def places(nat):
    out=[(t,t) for t in TOWNS]
    for sd,v in nat['d'].items():out+=[(code,sd+' '+g[0] if g[0]!=sd else sd) for code,g in v['sg'].items()]
    # 데이트 코스 영상은 번호 앞에 d:를 붙여 따로 둔다.
    return [('d:'+k,n) for k,n in out]+out

def due(old,all_,now):
    """처음인 곳부터, 다음은 오래된 곳부터. 이레가 안 된 곳은 다시 찾지 않는다."""
    at=lambda p:(old.get(p[0]) or {}).get('at',0)
    return sorted((p for p in all_ if now-at(p)>=AGAIN),key=at)[:LIMIT]

def read(doc):
    out=[]
    for x in doc.get('items') or []:
        i=(x.get('id') or {}).get('videoId') or '';s=x.get('snippet') or {}
        if re.fullmatch(r'[A-Za-z0-9_-]{11}',i) and s.get('title'):out.append([i,html.unescape(s['title']),html.unescape(s.get('channelTitle') or '')])
    return out

def ask(key,name):
    q=dict(part='snippet',type='video',q=name,maxResults=EACH,regionCode='KR',relevanceLanguage='ko',safeSearch='strict',videoEmbeddable='true',videoSyndicated='true')
    # 열쇠는 주소가 아니라 머리말로 보내 오류 글에 섞이지 않게 한다.
    req=urllib.request.Request(API+'?'+urllib.parse.urlencode(q),headers={'X-Goog-Api-Key':key})
    try:
        with urllib.request.urlopen(req,timeout=30) as r:return read(json.loads(r.read()))
    except urllib.error.HTTPError as e:raise RuntimeError(f'유튜브 {e.code}') from None
    except (OSError,ValueError) as e:raise RuntimeError('유튜브 '+type(e).__name__) from None

def update(old,all_,key,now,ask=ask):
    """오래된 것은 새로 받지 못했어도 지운다."""
    names=dict(all_);out={k:v for k,v in old.items() if k in names and now-v.get('at',0)<KEEP};done=0;why=''
    for k,name in due(old,all_,now) if key else []:
        try:out[k]=dict(at=now,n=name,v=ask(key,name+(' 데이트 코스' if k.startswith('d:') else ' 맛집')));done+=1
        except RuntimeError as e:why=str(e);break
    return out,done,why

def main(path):
    path=Path(path);now=int(time.time())
    try:old=json.loads(path.read_text())
    except (OSError,ValueError):old={}
    out,done,why=update(old,places(json.loads(Path('app/nat/index.json').read_text())),os.getenv('YOUTUBE_KEY','').strip(),now)
    path.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
    print('새로 찾은 곳',done,'· 담긴 곳',len(out),why and '· 멈춘 까닭 '+why)

if __name__=='__main__':main(sys.argv[1])

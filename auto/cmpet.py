"""청약홈 경쟁률, 당첨가점, 특별공급 신청현황을 공고마다 app/nat/cmpet/{주택관리번호}.json에 적는다.

공공데이터포털 "한국부동산원_청약홈 청약접수 경쟁률 및 특별공급 신청현황"(15098905)을 쓴다. app/nat/apply.json에 실린 공고만 받는다.
접수 첫날부터 당첨 발표 다음 날까지는 여섯 시간마다, 그 뒤에는 하루에 한 번 다시 받는다.
받지 못했거나 모양이 어긋난 공고는 앞서 받은 파일을 그대로 둔다. 값이 없는 공고는 파일을 만들지 않는다.
"""
import json,os,re,sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timedelta
from pathlib import Path
if __package__:from . import apply as A
else:import apply as A
BASE='https://api.odcloud.kr/api/ApplyhomeInfoCmpetRtSvc/v1/'
OUT=Path('app/nat/cmpet')
AREAS=('해당지역','기타경기','기타지역')
# 특별공급 유형: 배정 세대수 칸, 접수 건수 칸의 가운데 이름
SPECIAL=(('다자녀','MNYCH','MNYCH'),('신혼부부','NWWDS_NMTW','NWWDS_NMTW'),('생애최초','LFE_FRST','LFE_FRST'),('청년','YGMN','YGMN'),('노부모부양','OLD_PARNTS_SUPORT','OPS'),('신생아','NWBB_NWBBSHR','NWBB_NWBBSHR'))
CANCEL=(('일반공급','NORMAL'),('다자녀','MNYCH'),('신혼부부','NWWDS'),('생애최초','LFE_FRST'),('노부모부양','OLD_PARNTS_SUPORT'),('기관추천','INSTT_RECOMEND'))
LEFT={'무순위(사후)':'getRemndrLttotPblancCmpet','무순위':'getRemndrLttotPblancCmpet','계약 취소분 재공급':'getCancResplLttotPblancCmpet','임의공급':'getOPTLttotPblancCmpet'}

def count(v):
    """세대수와 접수 건수. 숫자가 아니면 자료 모양이 바뀐 것이라 멈춘다."""
    t=str(0 if v is None else v).replace(',','').strip()
    if not re.fullmatch(r'\d+',t):raise ValueError('건수')
    return int(t)
def rate(v):
    """'13.86'은 그대로, '(△52)'는 52세대 미달이라 '-52', 값이 없으면 빈 글."""
    t=str('' if v is None else v).replace(',','').strip()
    if t in ('','-'):return ''
    if m:=re.fullmatch(r'\(△(\d+)\)',t):return '-'+m[1]
    if re.fullmatch(r'\d+(\.\d+)?',t):return t
    raise ValueError('경쟁률')
def score(v):
    """당첨가점. 0, -1, '-'는 가점으로 뽑은 사람이 없다는 뜻이라 싣지 않는다."""
    t=str('' if v is None else v).strip()
    if t in ('','-','-1','0'):return None
    if not re.fullmatch(r'\d+(\.\d+)?',t) or not 0<float(t)<=84:raise ValueError('가점')
    return float(t) if '.' in t else int(t)
def names(rows):
    """주택형 이름을 작은 집부터. 같은 이름이 둘이면 면적을 소수 자리까지 적어 가른다."""
    part={t:re.fullmatch(r'0*(\d+)(\.\d+)?\s*(\S*)',t) for t in {str(r.get('HOUSE_TY') or '').strip() for r in rows}}
    if not all(part.values()):raise ValueError('주택형')
    short={t:A.area(t) for t in part};twice={v for v in short.values() if list(short.values()).count(v)>1}
    exact=lambda m:f'{float(m[1]+(m[2] or "")):g}㎡'+(' '+m[3] if m[3] else '')
    out={t:exact(part[t]) if short[t] in twice else short[t] for t in part}
    if len(set(out.values()))<len(out):raise ValueError('주택형 이름')
    return dict(sorted(out.items(),key=lambda v:(int(part[v[0]][1]),part[v[0]][3],v[0])))
def own(rows,no):
    if any(str(r.get('HOUSE_MANAGE_NO'))!=no for r in rows):raise ValueError('다른 공고')
    return rows

def apt(ranks,scores,special):
    """민영, 공공 분양. 주택형마다 [이름, 일반공급 세대수, 순위와 지역별 접수, 당첨가점, 특별공급]."""
    name=names([*ranks,*scores,*special]);out={t:dict(ty=n) for t,n in name.items()}
    key=lambda r:str(r.get('HOUSE_TY') or '').strip()
    order=lambda r:(int(r['SUBSCRPT_RANK_CODE']),AREAS.index(r['RESIDE_SENM']) if r.get('RESIDE_SENM') in AREAS else 9)
    for r in sorted(ranks,key=order):
        rank,area,n,got,how=int(r['SUBSCRPT_RANK_CODE']),str(r.get('RESIDE_SENM') or ''),count(r['SUPLY_HSHLDCO']),count(r['REQ_CNT']),rate(r.get('CMPET_RATE'))
        if rank not in (1,2) or area not in AREAS:raise ValueError('순위')
        t=out[key(r)]
        if t.setdefault('n',n)!=n:raise ValueError('세대수')
        if got or how:t.setdefault('r',[]).append([rank,area,got,how])
    points={}
    for r in scores:points[key(r),str(r.get('RESIDE_SENM') or '')]=[score(r.get(k)) for k in ('LWET_SCORE','TOP_SCORE','AVRG_SCORE')]
    # 가점 조회에 아직 없으면 경쟁률 조회에 함께 오는 값을 쓴다(평균이 정수로 반올림되어 있다).
    for r in ranks:
        if int(r['SUBSCRPT_RANK_CODE'])==1:points.setdefault((key(r),str(r.get('RESIDE_SENM') or '')),[score(r.get(k)) for k in ('LWET_SCORE','TOP_SCORE','AVRG_SCORE')])
    for (ty,area),v in points.items():
        if area not in AREAS:raise ValueError('지역')
        if v[0] is not None and v[1] is not None:
            if not v[0]<=(v[2] or v[0])<=v[1]:raise ValueError('가점 순서')
            out[ty].setdefault('g',[]).append([area,*v])
    for t in out.values():
        if 'g' in t:t['g'].sort(key=lambda g:AREAS.index(g[0]))
    for r in special:
        kinds=[]
        for label,home,ask in SPECIAL:
            n=count(r.get(home+'_HSHLDCO'));got=[count(r.get(f'{a}_{ask}_CNT')) for a in ('CRSPAREA','CTPRVN','ETC_AREA')]
            if n or sum(got):kinds.append([label,n,*got])
        for label,home in (('기관추천','INSTT_RECOMEND'),('이전기관','TRANSR_INSTT_ENFSN')):
            n=count(r.get(home+'_HSHLDCO'));got=count(r.get(home+('_DCSN_CNT' if home=='INSTT_RECOMEND' else '_CNT')))
            if n or got:kinds.append([label,n,got,0,0])
        total=count(r.get('SPSPLY_HSHLDCO'))
        if kinds or total:out[key(r)].update(sn=total,s=kinds)
    return [t for t in out.values() if len(t)>2 or t.get('r')]
def left(rows):
    """무순위와 임의공급. 주택형마다 [이름, 세대수, 접수, 경쟁률]."""
    name=names(rows)
    return [dict(ty=name[str(r['HOUSE_TY']).strip()],n=count(r['SUPLY_HSHLDCO']),r=[['',count(r['REQ_CNT']),rate(r.get('CMPET_RATE'))]]) for r in rows]
def cancel(rows):
    """계약 취소분 재공급. 세대가 배정된 유형만 [유형, 세대수, 접수, 경쟁률]."""
    name=names(rows);out=[]
    for r in rows:
        kinds=[[label,count(r.get(k+'_HSHLDCO')),count(r.get(k+'_REQ_CNT')),rate(r.get(k+'_CMPET_RATE'))] for label,k in CANCEL]
        out.append(dict(ty=name[str(r['HOUSE_TY']).strip()],n=count(r['SUPLY_HSHLDCO']),k=[k for k in kinds if k[1] or k[2]]))
    return out

def steps(x):
    """접수 첫날과 당첨 발표일. 발표일이 없으면 마지막 날짜."""
    days=[d for e in x['s'][1:] for d in e[1:]];shown=[e[-1] for e in x['s'] if e[0]=='당첨 발표']
    return min(days),(shown[0] if shown else max(days))
def due(x,seen,now):
    """이번에 다시 받을 공고인가. seen은 지난번에 받은 때."""
    first,shown=steps(x);today=now.strftime('%Y-%m-%d')
    if today<first:return False
    if not seen:return True
    age=now-datetime.strptime(seen,'%Y-%m-%d %H:%M')
    closed=today>(datetime.strptime(shown,'%Y-%m-%d')+timedelta(days=1)).strftime('%Y-%m-%d')
    return age>=(timedelta(hours=23) if closed else timedelta(hours=5,minutes=30))
def fetch(call,x):
    """한 공고의 주택형 목록. 값이 하나도 없으면 빈 목록."""
    no=x['no'];ask=lambda name:own(A.pages(call,name,**{'cond[HOUSE_MANAGE_NO::EQ]':no}),no)
    if x['cat']=='분양':return 'apt',apt(ask('getAPTLttotPblancCmpet'),ask('getAptLttotPblancScore'),ask('getAPTSpsplyReqstStus'))
    name=LEFT.get(x['ty'])
    if not name:return '',[]
    rows=ask(name)
    return ('cancel',cancel(rows)) if 'Canc' in name else ('left',left(rows))
def gather(call,items,index,now,save,mark=lambda out:None):
    """받을 차례인 공고를 받아 save(공고, 자료)로 넘기고 {공고: [받은 때, 파일이 있으면 1]}을 돌려준다. 하나를 마칠 때마다 mark(지금까지의 목록)를 부른다."""
    stamp=now.strftime('%Y-%m-%d %H:%M');todo=[x for x in items if due(x,(index.get(x['no']) or [''])[0],now)];denied=[]
    def one(x):
        # 접근이 거부되면 남은 공고는 묻지 않는다.
        if denied:return x,denied[0]
        try:return x,fetch(call,x)
        except A.Denied as e:denied.append(e);return x,e
        except Exception as e:return x,e
    out={x['no']:index[x['no']] for x in items if x['no'] in index};failed=0
    with ThreadPoolExecutor(4) as pool:
        for x,res in pool.map(one,todo):
            if isinstance(res,Exception):failed+=1;continue
            kind,types=res;had=(index.get(x['no']) or ['',0])[1]
            if types:save(x['no'],dict(at=stamp,no=x['no'],k=kind,t=types))
            # 받은 값이 비어도 앞서 받은 파일은 지우지 않는다.
            out[x['no']]=[stamp,1 if types or had else 0];mark(out)
    if denied:raise denied[0]
    return out,len(todo),failed
def put(path,data):
    """다 쓴 다음에 바꿔 놓는다. 쓰다 멈춰도 반쯤 쓴 파일이 남지 않는다(.tmp는 .gitignore에 있다)."""
    tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')));tmp.replace(path)
def main():
    key=os.getenv('APPLY_KEY','').strip() or os.getenv('DATA_GO_KR_KEY','').strip();now=datetime.now(A.KST).replace(tzinfo=None)
    if not key:return print('청약 경쟁률: 열쇠 없음')
    try:items=json.loads(A.OUT.read_text())['items'];index=json.loads((OUT/'index.json').read_text()) if (OUT/'index.json').exists() else {}
    except (OSError,ValueError,KeyError):return print('::warning::청약 경쟁률: 공고 목록을 읽지 못함')
    OUT.mkdir(parents=True,exist_ok=True)
    for f in OUT.glob('*.tmp'):f.unlink()
    listed={x['no'] for x in items};keep=lambda out:put(OUT/'index.json',dict(sorted(out.items())))
    try:index,asked,failed=gather(A.caller(key,BASE),items,index,now,lambda no,data:put(OUT/f'{no}.json',data),keep)
    except A.Denied as e:return print('청약 경쟁률: 접근 거부',e,'· 앞 자료 유지')
    # 목록에서 빠진 공고의 파일은 치우고, 파일이 없는데 있다고 적힌 것은 고친다.
    for f in OUT.glob('*.json'):
        if f.stem!='index' and f.stem not in listed:f.unlink()
    for no,v in index.items():
        if v[1] and not (OUT/f'{no}.json').exists():v[1]=0
    keep(index)
    print('청약 경쟁률',asked,'건 확인, 값이 있는 공고',sum(v[1] for v in index.values()),'건'+(f', 받지 못함 {failed}건' if failed else ''))
    if failed and failed==asked:print('::warning::청약 경쟁률을 하나도 받지 못해 앞 자료를 둠')
if __name__=='__main__':main()

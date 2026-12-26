"""매매가 없고 빌려주기만 하는 아파트 단지를 골라 전월세 자료(app/rent/m*.json)에 적는다. 저장소 뿌리에서 실행한다.

이런 곳은 입주 조건이 따로 있고 값이 싸서 찾기 결과의 앞에 나온다. 전월세 신고 자료에는 표시가 없어 두 가지로 고른다.
  1. 관리사무소가 적은 분양 형태(app/facts/managed, K-apt 주간 파일)가 임대이고, 여러 해 동안 매매 신고가 없는 단지
  2. 분양 형태를 모르고 여러 해 동안 매매 신고가 없는 단지. 새로 지은 단지는 아직 팔 수 없어서, 작은 건물은 주인이 통째로
     빌려주는 곳이 많아서 고르지 않는다.
분양이라고 적힌 단지는 매매가 없어도 고르지 않는다.

q  고른 단지 모두
qp 그 가운데 공공임대. 임대세대수가 공공으로 적혔거나 이름에 드러난 곳
qr 그 가운데 임대인 것만 확인된 곳. 민간으로 적은 칸은 공공인 곳도 섞여 있어(행복주택, LH) 민간이라고 적지 않는다.
qm 고르지는 않지만 분양 세대와 공공임대 세대가 함께 있다고 적힌 단지. 매매 신고가 있어도 적는다.
"""
import json,re
from pathlib import Path
from xml.sax.saxutils import escape
if __package__:from .identity import identify
else:from identity import identify

YEARS,NEW,SMALL=4,2,100
PUBLIC=re.compile(r'LH|엘에이치|휴먼시아|행복주택|주공|국민임대|영구임대|공공임대')
short=lambda s:re.sub(r'아파트|단지|[\s()·,.\-]','',s)

def sold(code,year,hist=Path('app/hist')):
    """매매가 신고된 단지의 번호와 (동, 이름). 올해까지 네 해가 다 있어야 하고, 하나라도 없으면 None."""
    refs=set();names=set()
    for y in range(year-YEARS+1,year+1):
        path=hist/str(y)/f'{code}.json'
        if not path.exists():
            # 새해 첫 며칠은 올해 파일이 아직 없다.
            if y==year:continue
            return None
        for key in json.loads(path.read_text()):
            umd,jb,name=key.split('|',2);names.add((umd,short(name)))
            for k in ((umd,jb,name),(escape(umd),escape(jb),escape(name))):refs.add(identify((code,*k),False,{})[1][:16])
    return (refs,names) if refs else None

def offices(code,towns,facts):
    """관리사무소 자료를 (동, 지번)과 (동, 이름)으로 찾게 한다."""
    path=facts/'managed'/f'{code}.json';lots={};names={}
    if path.exists():
        for r in json.loads(path.read_text()):
            town=towns.get(r['b'])
            if town and r.get('form'):
                lots.setdefault((town,r['l']),[]).append(r);names.setdefault((town,short(r['n'])),[]).append(r)
    return lots,names

def kind(rows,name):
    """이 단지로 볼 수 있는 자료가 모두 임대면 'p'(공공)나 'r', 분양이나 사택이면 '', 모르면 None.
    혼합은 임대동만 따로 신고된 것일 수 있어 모르는 것으로 본다."""
    forms={r['form'] for r in rows}
    if '임대' not in forms and '혼합' not in forms:return ''
    if forms!={'임대'}:return None
    return 'p' if any(r.get('pub') for r in rows) or PUBLIC.search(name) else 'r'

def mixed(rows):
    return bool(rows) and all(r['form']=='혼합' for r in rows) and any(r.get('pub') for r in rows)

def unsold(code,homes,year,lot={},hist=Path('app/hist'),facts=Path('app/facts')):
    """homes: {번호: [동, 이름, 지은 해]}, lot: {번호: 지번}. {'q':[...],'qp':[...],'qr':[...],'qm':[...]}. 확인할 매매 자료가 없으면 고르지 않는다."""
    out={'q':[],'qp':[],'qr':[],'qm':[]};was=sold(code,year,hist)
    if not was:return out
    refs,names=was;path=facts/'homes'/f'{code}.json';size={};towns={}
    if path.exists():
        for b,(town,rows) in json.loads(path.read_text()).items():
            towns[b]=town.split(' ')[-1]
            for x in rows:
                if x[2]==1:size.setdefault((towns[b],short(x[1])),[]).append(x[4] or 0)
    lots,named=offices(code,towns,facts)
    for ref,(umd,name,*built) in sorted(homes.items()):
        key=(umd.split(' ')[-1],short(name));here=lots.get((key[0],lot.get(ref)),[]);same=[r for r in here if short(r['n'])==key[1]]
        # 이름까지 같은 자료가 없으면 지번으로 이은 것과 이름으로 이은 것을 함께 본다. 둘이 다르게 말하면 모르는 것으로 둔다.
        seen=[rows for rows in ([same] if same else [here,named.get(key,[])]) if rows]
        if seen and all(map(mixed,seen)):out['qm'].append(ref)
        if ref in refs or (umd,short(name)) in names:continue
        said={kind(rows,name) for rows in seen}
        found=said.pop() if len(said)==1 else None
        if found=='':continue
        if found is None:
            many=size.get(key,[])
            if built and built[0]>year-NEW or len(many)==1 and 0<many[0]<SMALL:continue
        out['q'].append(ref)
        if found:out['q'+found].append(ref)
    return out

if __name__=='__main__':
    # 받아 둔 신고 자료가 없는 곳에서는 지번을 몰라 이름으로만 잇는다.
    import collections
    from datetime import datetime,timedelta,timezone
    year=datetime.now(timezone(timedelta(hours=9))).year;n=collections.Counter()
    for path in sorted(Path('app/rent').glob('m[0-9]*.json')):
        data=json.loads(path.read_text());got=unsold(path.stem[1:],data['n'],year);rows=data.pop('d')
        for k,v in got.items():data.pop(k,None);n[k]+=len(v)
        path.write_text(json.dumps({**data,**got,'d':rows},ensure_ascii=False,separators=(',',':')))
    print('임대만 하는 것으로 고른 단지',dict(n))

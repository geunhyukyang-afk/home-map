"""매매 신고가 한 번도 없는 아파트 단지를 골라 전월세 자료(app/rent/m*.json)에 q로 적는다. 저장소 뿌리에서 실행한다.

공공임대처럼 자격을 갖추고 뽑혀야 들어가는 집은 값이 싸서 찾기 결과의 앞에 나온다. 신고 자료에는 임대주택이라는 표시가 없으므로
여러 해 동안 매매가 한 건도 신고되지 않은 단지를 고른다. 임대주택이라고 단정하지 않고, 앱은 입주 자격을 확인하라고만 적는다.
새로 지은 단지는 아직 팔 수 없어서, 작은 건물은 주인이 통째로 빌려주는 곳이 많아서 고르지 않는다.
"""
import json,re
from pathlib import Path
from xml.sax.saxutils import escape
if __package__:from .identity import identify
else:from identity import identify

YEARS,NEW,SMALL=4,2,100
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

def unsold(code,homes,year,hist=Path('app/hist'),facts=Path('app/facts/homes')):
    """homes: {번호: [동, 이름, 지은 해]}. 확인할 매매 자료가 없으면 아무것도 고르지 않는다."""
    was=sold(code,year,hist)
    if not was:return []
    refs,names=was;path=facts/f'{code}.json';size={}
    if path.exists():
        for town,rows in json.loads(path.read_text()).values():
            for x in rows:
                if x[2]==1:size.setdefault((town.split(' ')[-1],short(x[1])),[]).append(x[4] or 0)
    out=[]
    for ref,(umd,name,*built) in homes.items():
        if ref in refs or (umd,short(name)) in names or built and built[0]>year-NEW:continue
        many=size.get((umd.split(' ')[-1],short(name)),[])
        if len(many)==1 and 0<many[0]<SMALL:continue
        out.append(ref)
    return sorted(out)

if __name__=='__main__':
    from datetime import datetime,timedelta,timezone
    year=datetime.now(timezone(timedelta(hours=9))).year;n=0
    for path in sorted(Path('app/rent').glob('m[0-9]*.json')):
        data=json.loads(path.read_text());q=unsold(path.stem[1:],data['n'],year);n+=len(q)
        data.pop('q',None);rows=data.pop('d')
        path.write_text(json.dumps({**data,'q':q,'d':rows},ensure_ascii=False,separators=(',',':')))
    print('매매 신고가 없는 단지',n)

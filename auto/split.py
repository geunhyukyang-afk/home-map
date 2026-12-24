"""시군구별 실거래 파일.

시도 파일(app/nat/0.json, v0.json …)은 그대로 두고, 같은 줄을 시군구마다 나눠
app/nat/sg/{시군구}.json(아파트)과 app/nat/sg/v{시군구}.json(빌라)에 한 번 더 적는다.
줄 모양은 시도 파일과 같다. 한 시군구만 고른 사람이 시도 파일을 통째로 받지 않게 하려는 것이다.
index.json의 'sgf'가 1이면 이 파일들이 있다. 줄이 없는 시군구는 파일도 없다(색인의 건수가 0).
"""
import collections,glob,json,os

def write(folder,apts,villas):
    """한 시도의 줄을 시군구별로 나눠 적고, 적은 파일 이름을 돌려준다."""
    os.makedirs(folder,exist_ok=True);made=[]
    for head,rows in (('',apts),('v',villas)):
        by=collections.defaultdict(list)
        for e in rows:by[e['sg']].append(e)
        for sg,part in by.items():
            if not(sg.isdigit() and len(sg)==5):raise ValueError('시군구 번호가 아님 '+sg)
            name=f'{head}{sg}.json'
            json.dump(part,open(os.path.join(folder,name),'w'),ensure_ascii=False,separators=(',',':'))
            made.append(name)
    return made

def clear(folder):
    """앞 자료의 파일을 치운다. 없어진 시군구의 파일이 남지 않게 새로 적기 전에 부른다."""
    for p in glob.glob(os.path.join(folder,'*.json')):os.remove(p)

if __name__=='__main__':
    # 이미 게시된 시도 파일에서 다시 만든다(수집 없이 한 번 채울 때).
    root='app/nat';idx=json.load(open(f'{root}/index.json'));clear(f'{root}/sg');n=0
    for d in idx['d'].values():
        i=d['f'];n+=len(write(f'{root}/sg',json.load(open(f'{root}/{i}.json')),json.load(open(f'{root}/v{i}.json'))))
    idx['sgf']=1
    json.dump(idx,open(f'{root}/index.json','w'),ensure_ascii=False,separators=(',',':'))
    print('시군구 파일',n)

"""단지 목록(apts.json) 만들기.
사용: python3 tools/build.py <meta/apt 문서 파일>
 - 앱 기본 단지(tools/base.json)와 앱 데이터베이스 meta/apt 문서(추가·수정·삭제)를 합칩니다.
 - 공개 정보만 남깁니다(개인 정보·출퇴근·직장 좌표는 넣지 않음).
 - 자리는 공공 자료에서 찾은 것(tools/public-ll.json)만 적습니다. 카카오에서 찾은 자리와 주변 시설은 저장할 수 없어 넣지 않고, 화면이 볼 때 찾습니다.
"""
import json, sys, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
base = json.load(open(os.path.join(root, 'tools', 'base.json'), encoding='utf-8'))
doc = {}
if len(sys.argv) > 1:
    for line in open(sys.argv[1], encoding='utf-8'):
        i = line.find('{')
        if i < 0: continue
        try: o = json.loads(line[i:])
        except Exception: continue
        doc = o.get('data', o)
        if 'add' in doc or 'set' in doc: break
PUB = json.load(open(os.path.join(root, 'tools', 'public-ll.json'), encoding='utf-8'))
KEEP = ['id','n','rg','st','w','ar','hh','yr','heat','tr','reg','ask','jt','tp','far','park','kb']
by = {a['id']: dict(a) for a in base}
for a in doc.get('add', []) or []:
    by[a['id']] = {**by.get(a['id'], {}), **a}
for k, v in (doc.get('set') or {}).items():
    if k in by: by[k].update(v)
for k in doc.get('del', []) or []:
    by.pop(k, None)
out = []
for a in by.values():
    b = {k: a[k] for k in KEEP if a.get(k) is not None}
    if a['id'] in PUB: b['ll'] = PUB[a['id']]
    tr = [t for t in (a.get('tr') or []) if t and len(t) > 2 and t[2]]
    if tr: b['p'] = tr[-1][2]; b['pd'] = tr[-1][0]
    out.append(b)
res = {'upd': doc.get('upd', ''), 'n': len(out), 'apts': out}
json.dump(res, open(os.path.join(root, 'apts.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('단지', len(out))

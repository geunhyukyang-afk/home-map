"""위치를 아는 단지가 하나도 없는 시군구를 지도에 놓을 자리. 동 이름과 같은 초등학교가 모인 곳의 가운데를 쓴다."""
import collections, json, math, os, re, statistics

def school_places(path='app/facts/schools.json'):
    found = collections.defaultdict(list)
    for s in json.load(open(path)):
        if s[1] == '초등학교':
            found[s[0]].append((s[3], s[4]))
    return found

def km(a, b):
    return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 88)

def center(sg, places, near=(), city='', folder='app/facts/homes', reach=12):
    """near: 같은 시도에서 자리를 아는 시군구들. 이름이 같은 다른 지방 학교를 거른다.
    city: 학교 이름 앞에 도시 이름이 붙는 곳이 많다(서울혜화초등학교)."""
    path = f'{folder}/{sg}.json'
    if not os.path.exists(path):
        return None
    hits = []
    for dong, _ in json.load(open(path)).values():
        for w in {re.sub(r'(\d+가|[동읍면리가])$', '', w) for w in dong.split()}:
            names = {w + '초등학교', city + w + '초등학교'}
            hits += [(w, p) for n in names for p in places.get(n, []) if len(w) > 1]
    # 이름이 다른 학교가 가장 많이 모인 곳을 고른다. 두 곳도 모이지 않으면 자리를 정하지 않는다.
    best = None
    for _, p in hits:
        group = [(w, q) for w, q in hits if km(p, q) <= reach]
        gap = min((km(p, n) for n in near), default=0)
        score = (gap <= 40, len({w for w, _ in group}), -gap)
        if best is None or score > best[0]:
            best = (score, group)
    if best and best[0][1] < 2:
        # 섬이나 산골은 학교가 멀리 떨어져 있다. 전국에 하나뿐인 이름만 믿는다.
        group = [(w, p) for w, p in hits if len(places.get(w + '초등학교', [])) == 1]
        best = group and (None, group)
    if not best:
        return None
    return tuple(round(statistics.median(q[i] for _, q in best[1]), 3) for i in (0, 1))

"""app/facts/date-towns.json 만들기: 밥집, 카페, 가 볼 곳이 걸어서 이어지는 동네 목록.

받아 둔 한국관광공사 장소(app/facts/tour)와 여행 코스(app/facts/course.json)만 센다. 새로 받는 것은 없다.
한 줄: [이름, 시군구 번호, 위도, 경도, 점수, 둘레의 밥집과 카페 수, 가 볼 곳 수, 그곳이 들어간 관광공사 코스 수, 1이면 물가와 숲처럼 밥집이 떨어져 있어 타고 다니는 곳]
점수는 우리가 정한 셈이다. 많이 모여 있고 여행 코스에 자주 나올수록 높다. 사람 수나 인기 순위가 아니다.
"""
import glob, json, math, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'app')
# 동네의 이름이 될 만한 곳: 걷고 둘러보는 자리. 비석, 터, 학교, 시설은 이름으로 쓰지 않는다.
HUB = re.compile(r'숲|공원|호수|저수지|거리|골목|길$|마을|시장|해변|해수욕장|한강|궁$|경복궁|한옥|성곽|화성$|산성|전망|타워|수목원|정원|미술관|유원지|광장|단지|항$|포구|다리$|섬|로데오|테마파크')
NOT = re.compile(r'체육|근린|추모|현충|전적|고분|묘|터$|탑$|비$|기념|교육|체험|센터|학습|어린이|캠핑|휴게|관광특구|노인|복지|주차|생가|산단|공단|농장|박물관$|야외공연장|문화관|포장마차|^한강$|호$|\[')
# 걸으러, 쉬러 많이 가는 곳은 앞세우고, 음식 이름이 붙은 골목은 뒤로 둔다.
LOVE = re.compile(r'단길|길거리|카페거리|한옥|호수|해변|해수욕장|서울숲|행궁|두물머리|물의 ?정원|성곽|벽화|한강|거리$|마을$')
DISH = re.compile(r'곱창|아구|쌈밥|족발|순대|떡볶이|꽃게|두부|갈비|국수|호떡|불고기|붕어|먹자|음식|짬뽕|닭|회센터|수산')
# 물가와 숲. 밥집이 멀어도 차나 버스로 한나절을 보내는 곳이다.
WATER = re.compile(r'호수|저수지|해변|해수욕장|한강|두물머리|물의 ?정원|수목원|세미원|섬|포구|항$|숲$')
# 앱의 '바로 선택' 동네. 이름과 자리를 앱과 같게 둔다(app/priv/core.js의 DTOWNS).
SEED = [['서울숲', 37.5444, 127.0374], ['연남동', 37.5627, 126.9256], ['북촌', 37.5826, 126.9836], ['석촌호수', 37.5081, 127.1003],
        ['광안리', 35.1532, 129.1187], ['행궁동', 37.2825, 127.0146], ['전주한옥마을', 35.815, 127.153], ['동성로', 35.8693, 128.5956]]
WALK, RIDE, APART, MOST = 800, 2500, 1200, 420


def meters(a, b):
    k = math.cos((a[0] + b[0]) / 2 * math.pi / 180)
    return math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * k)


class Near:
    """0.01도 칸으로 나눠 가까운 점만 본다."""
    def __init__(self, rows):
        self.g = {}
        for r in rows:
            self.g.setdefault((int(r[0] * 100), int(r[1] * 100)), []).append(r)

    def around(self, ll, far):
        n = int(far / 880) + 1
        y, x = int(ll[0] * 100), int(ll[1] * 100)
        for a in range(y - n, y + n + 1):
            for b in range(x - n, x + n + 1):
                for r in self.g.get((a, b), ()):
                    if meters(ll, r) <= far:
                        yield r


def build(places, courses, spots):
    """places: [번호, 이름, 위도, 경도, 갈래], courses: {번호: 코스 수}, spots: [위도, 경도, 시군구 번호]"""
    eat = Near([(p[2], p[3]) for p in places if p[4] in ('food', 'cafe')])
    see = Near([(p[2], p[3]) for p in places if p[4] == 'date'])
    land, rows = Near(spots), []
    count = lambda ll, far: (sum(1 for _ in eat.around(ll, far)), sum(1 for _ in see.around(ll, far)))
    for no, name, la, ln, kind in places:
        name = re.sub(r'\s*[\[(][^\])]*[\])]', '', name).strip()
        if kind != 'date' or not (HUB.search(name) or WATER.search(name)) or NOT.search(name) or len(name) > 14:
            continue
        ll, co, ride = (la, ln), courses.get(no, 0), 0
        e, s = count(ll, WALK)
        if e < 4 or s < 3:
            e, s = count(ll, RIDE)
            if not WATER.search(name) or e < 3:
                continue
            ride = 1
        rows.append([name, ll, round((min(e, 45) * .5 + min(s, 25) * .7) * (.35 if ride else 1) + min(co, 5) * 5 + (8 if LOVE.search(name) else 0) - (10 if DISH.search(name) else 0), 1), e, s, co, ride])
    rows.sort(key=lambda r: (-r[2], r[0]))
    first = []
    for name, la, ln in SEED:
        e, s = count((la, ln), WALK)
        co = max([r[5] for r in rows if meters(r[1], (la, ln)) < WALK] or [0])
        first.append([name, (la, ln), round(min(e, 45) * .5 + min(s, 25) * .7 + min(co, 5) * 5 + 8, 1), e, s, co, 0])
    rows = first + rows
    out = []
    for r in rows:
        if any(meters(r[1], (o[2], o[3])) < APART for o in out):
            continue
        near = min(land.around(r[1], 4000), key=lambda q: meters(r[1], q), default=None)
        if near:
            out.append([r[0], near[2], round(r[1][0], 5), round(r[1][1], 5), r[2], r[3], r[4], r[5], r[6]])
        if len(out) >= MOST:
            break
    return sorted(out, key=lambda o: (-o[4], o[0]))


def main():
    places, seen = [], set()
    for f in sorted(glob.glob(os.path.join(ROOT, 'facts/tour/*_*.json'))):
        for r in json.load(open(f, encoding='utf-8')):
            if r[0] not in seen:
                seen.add(r[0])
                places.append(r[:5])
    doc, courses = json.load(open(os.path.join(ROOT, 'facts/course.json'), encoding='utf-8')), {}
    for c in doc['list']:
        for s in c[2]:
            courses[s[0]] = courses.get(s[0], 0) + 1
    spots = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'facts/spots/*.json'))):
        code = os.path.basename(f)[:-5]
        if not code.isdigit():
            continue
        for d in json.load(open(f, encoding='utf-8')).values():
            spots += [(v[0], v[1], code) for v in d.values()]
    out = build(places, courses, spots)
    if len(out) < 100:
        sys.exit('동네가 너무 적다: %d' % len(out))
    path = os.path.join(ROOT, 'facts/date-towns.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump({'asOf': doc['asOf'], 'source': '한국관광공사 장소와 여행코스를 센 값', 'license': doc.get('license', ''), 'list': out}, f, ensure_ascii=False, separators=(',', ':'))
    print(len(out), os.path.getsize(path))


if __name__ == '__main__':
    main()

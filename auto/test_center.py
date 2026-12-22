"""위치 아는 단지가 없는 시군구의 자리가 엉뚱한 지방으로 가지 않는지 본다. 저장소 뿌리에서 실행한다."""
import json, statistics, sys, unittest
sys.path.insert(0, 'auto')
from center import center, km, school_places

class Center(unittest.TestCase):
    def setUp(self):
        self.codes = json.load(open('auto/codes.json'))
        d = json.load(open('app/nat/index.json'))['d']
        # 단지 수가 0인 곳의 자리는 이 계산으로 만든 값이라 견주는 기준에서 뺀다.
        self.known = {k: (v[2], v[3]) for r in d.values() for k, v in r['sg'].items() if v[1]}
        self.places = school_places()

    def at(self, sg):
        near = [p for k, p in self.known.items() if k[:2] == sg[:2] and k != sg]
        return center(sg, self.places, near, self.codes[sg][0][:2])

    def test_close_to_known_districts(self):
        far = [km(p, self.known[sg]) for sg in self.known if (p := self.at(sg))]
        self.assertGreater(len(far), .9 * len(self.known))
        self.assertLess(statistics.median(far), 3)

    def test_districts_without_any_position(self):
        for sg, where in {'11110': (37.58, 126.99), '11470': (37.52, 126.86), '41597': (37.2, 127.1)}.items():
            self.assertLess(km(self.at(sg), where), 6)

if __name__ == '__main__':
    unittest.main()

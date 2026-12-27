import json,sys,tempfile,unittest
from datetime import datetime
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import weather as W
at=lambda s:datetime.fromisoformat(s+'+09:00')
class T(unittest.TestCase):
    def test_grid(self):
        # 기상청 활용가이드의 서울 종로구(60,127), 부산 중구(97,74), 제주시(53,38)
        self.assertEqual(W.grid(37.5714,126.9658),(60,127));self.assertEqual(W.grid(35.1032,129.0345),(97,74));self.assertEqual(W.grid(33.4996,126.5312),(53,38))
    def test_base(self):
        for now,want in(('2026-12-27T20:14:00','2026-12-27T17:00:00'),('2026-12-27T20:15:00','2026-12-27T20:00:00'),('2026-12-27T01:00:00','2026-12-26T23:00:00'),('2026-12-27T02:10:00','2026-12-26T23:00:00'),('2026-12-27T23:59:00','2026-12-27T23:00:00')):
            self.assertEqual(W.base(at(now)),at(want))
    def test_read(self):
        f=lambda c,v,h='2100':dict(category=c,fcstDate='20261227',fcstTime=h,fcstValue=v)
        L=[f('TMP','-3'),f('SKY','4'),f('PTY','3'),f('POP','60'),f('TMP','-900','1800'),f('SKY','1','1800'),f('PTY','0','1800'),f('POP','0','1800'),f('TMP','1','2200'),f('PCP','강수없음')]
        self.assertEqual(W.read(L),{'2026122721':[-3,4,3,60]})
    def test_points_and_build(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d)/'375_1269.json').write_text(json.dumps([[1,'a',37.5714,126.9658,'food',1,''],[2,'b',37.572,126.966,'food',1,''],[3,'c',37.7,126.8,'date',1,''],[4,'d',37.7,126.8,'date',1,''],[5,'e',37.7,126.8,'date',1,'']]))
            self.assertEqual(W.points(Path(d)),{'150_507':(60,127)})
        doc=W.build({'a':{'2026122721':[1,1,0,0],'2027010100':[1,1,0,0]},'b':{'2026122800':[2,3,1,60]}},at('2026-12-27T20:00:00'))
        self.assertEqual(doc['hours'],['2026122721','2026122800']);self.assertEqual(doc['cells'],{'a':[[1,1,0,0],None],'b':[None,[2,3,1,60]]})
    def test_had(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/'o';self.assertFalse(W.had(f,at('2026-12-27T20:00:00')));f.write_text('{"at":"2026-12-27T20:00:00+09:00"}')
            self.assertTrue(W.had(f,at('2026-12-27T20:00:00')));self.assertFalse(W.had(f,at('2026-12-27T23:00:00')))
if __name__=='__main__':unittest.main()

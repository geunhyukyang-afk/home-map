import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import green

R=dict(PARK_NM='왕숙근린공원',PARK_SE='근린공원',LATITUDE='37.6',LONGITUDE='127.1',PARK_AR='52,000',CNVNNC_FCLTY='화장실+주차장',REFERENCE_DATE='2026-08-01')
class T(unittest.TestCase):
    def test_kinds(self):
        self.assertEqual(green.park(R),['왕숙 근린공원',37.6,127.1,'근린공원',52000,'2026-08-01'])
        for k,v,why in (('PARK_SE','어린이공원','종류 어린이공원'),('PARK_SE','소공원','종류 소공원'),('PARK_SE','묘지공원','종류 묘지공원'),('PARK_AR','900','작음'),('PARK_AR','','넓이 없음'),('CNVNNC_FCLTY','','시설 안 적힘'),('LATITUDE','','자리 없음'),('PARK_NM','제3호근린공원','이름으로 알 수 없음'),('PARK_NM','근린공원','이름으로 알 수 없음'),('REFERENCE_DATE','','기준일 없음')):
            self.assertEqual(green.park({**R,k:v}),why)
    def test_names(self):
        self.assertEqual(green.name('일산호수공원(장항동)'),'일산호수공원');self.assertEqual(green.name('서울숲'),'서울숲');self.assertEqual(green.name('중앙공원'),'중앙공원')
    def test_same_place_once(self):
        L,why=green.pick([R,{**R,'REFERENCE_DATE':'2026-09-01'},{**R,'REFERENCE_DATE':'2020-01-01','PARK_NM':'다른근린공원'}],'2023-12-29')
        self.assertEqual([x[5] for x in L],['2026-09-01']);self.assertEqual(why['오래됨'],1)
        self.assertEqual(list(green.tiles(L)),['376_1271'])
if __name__=='__main__':unittest.main()

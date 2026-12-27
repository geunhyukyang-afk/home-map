import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import park
R=dict(PRKPLCE_NM='시험 공영주차장',LATITUDE='37.5712',LONGITUDE='126.9912',PARKINGCHRGE_INFO='유료',BASIC_TIME='30',BASIC_CHARGE='1,000',ADD_UNIT_TIME='10',ADD_UNIT_CHARGE='500',DAY_CMMTKT='',REFERENCE_DATE='2026-07-29')
class T(unittest.TestCase):
    def test_lot(self):
        self.assertEqual(park.lot(R),['시험 공영주차장',37.5712,126.9912,30,1000,10,500,0,'2026-07-29'])
        self.assertEqual(park.lot({**R,'PARKINGCHRGE_INFO':'무료','BASIC_CHARGE':'0','ADD_UNIT_CHARGE':'0'})[3:8],[0]*5)
        for k,v in [('ADD_UNIT_CHARGE',''),('BASIC_TIME','0'),('LATITUDE',''),('PARKINGCHRGE_INFO',''),('ADD_UNIT_CHARGE','90000'),('PRKPLCE_NM','거주자우선주차장')]:self.assertIsInstance(park.lot({**R,k:v}),str,k)
        self.assertIsInstance(park.lot({**R,'PARKINGCHRGE_INFO':'무료'}),str)
    def test_pick(self):
        L,why=park.pick([R,{**R,'REFERENCE_DATE':'2026-08-01'},{**R,'REFERENCE_DATE':'2019-01-01'}],'2023-12-27')
        self.assertEqual([x[8] for x in L],['2026-08-01']);self.assertEqual(why['오래됨'],1);self.assertEqual(list(park.tiles(L)),['375_1269'])
if __name__=='__main__':unittest.main()

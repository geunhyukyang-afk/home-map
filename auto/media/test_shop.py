import json,sys,tempfile,unittest
from pathlib import Path
from unittest import mock
sys.path[:0]=[str(Path(__file__).parent)]
import cost,shop,tour
class Shop(unittest.TestCase):
    def test_facts(self):
        self.assertEqual(shop.facts(dict(opentimefood='11:00~21:00',restdatefood='매주 월요일',firstmenu='돈까스',treatmenu='돈까스 / 우동',parkingfood='가능',infocenterfood='02-123-4567')),{'t':'11:00~21:00','r':'매주 월요일','f':'돈까스','m':'돈까스 / 우동','p':'가능','c':'02-123-4567','o':[660,1260,[1]]})
        v=shop.facts(dict(opentimefood='평일 11:00~21:00<br>주말 12:00~20:00',restdatefood='연중무휴',treatmenu='-'));self.assertEqual((v.get('o'),v['t'],v.get('m')),(None,'평일 11:00~21:00 / 주말 12:00~20:00',None))
        self.assertEqual(shop.facts({}),{})
    def test_day_share_and_order(self):
        with tempfile.TemporaryDirectory() as d,mock.patch.object(shop,'OUT',Path(d)/'shop'),mock.patch.object(tour,'OUT',Path(d)/'tour'),mock.patch.object(shop,'DAY',2):
            (Path(d)/'tour').mkdir();R=[[1,'먼 집',36.0,128.0,'food',1,'x'],[2,'가까운 집',37.5445,127.0375,'cafe',1,'x'],[3,'서울 집',37.60,127.10,'food',1,'x'],[4,'숲',37.5445,127.0375,'date',1,'x']]
            (Path(d)/'tour'/'375_1270.json').write_text(json.dumps(R));asked=[]
            get=lambda k,i,t:asked.append((i,t)) or dict(opentimefood='10:00~20:00',restdatefood='연중무휴')
            self.assertEqual(shop.main(get,'2026-12-28','k'),2);self.assertEqual(sorted(asked),[(2,'39'),(3,'39')])
            self.assertEqual(shop.main(get,'2026-12-28','k'),0);self.assertEqual(shop.main(get,'2026-12-29','k'),1);self.assertEqual(asked[-1],(1,'39'))
            I=json.loads((Path(d)/'shop'/'index.json').read_text());self.assertEqual((I['total'],len(I['cells'])),(3,3))
            before=(Path(d)/'shop'/'375_1270.json').read_text();shop.main(lambda *a:None,'2027-06-01','k');self.assertEqual((Path(d)/'shop'/'375_1270.json').read_text(),before)
if __name__=='__main__':unittest.main()

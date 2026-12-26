import tempfile,unittest
from datetime import datetime
from pathlib import Path
import verify as V
def item(day,price,floor=3,town='옥포읍 교항리',**more):
    d=dict(sggCd='27710',umdNm=town,jibun='1',aptNm='가 & 나',excluUseAr='84.9',dealYear='2026',dealMonth=day[:2],dealDay=day[3:],floor=str(floor),dealAmount=f'{price:,}',dealingGbn='중개거래',**more)
    return '<item>'+''.join(f"<{k}>{str(v).replace('&','&amp;')}</{k}>" for k,v in d.items())+'</item>'
class Verify(unittest.TestCase):
    def test_sorts_every_difference(self):
        rows=[item('12.01',20000),item('12.02',21000,cdealType='O',cdealDay='26.12.20'),item('12.03',22000)]
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'27710-202612.xml'
            p.write_text(f"<response><header><resultCode>000</resultCode></header><body><items>{''.join(rows)}</items><totalCount>3</totalCount></body></response>")
            live,gone=V.source([p],False)
        # The older row keeps only the last word of the town, and names are stored escaped.
        a=dict(sg='27710',rg='대구 달성군 교항리',jb='1',n='가 &amp; 나',ar=84.9,tr=[['26.09.30',1,1],['26.12.01',3,20000,0,1],['26.12.02',3,21000],['26.12.04',3,23000]])
        r,_=V.compare([a],live,gone,'26.10.01')
        self.assertEqual(dict(r),dict(same=1,left=1,gone=1,new=1))
    def test_every_district_has_a_turn(self):
        codes={str(i):0 for i in range(253)};self.assertEqual({c for d in range(26) for c in V.turn(codes,d,10)},set(codes))
    def test_months_cross_the_year(self):
        self.assertEqual(V.months(datetime(2027,1,5)),['202611','202612','202701'])
